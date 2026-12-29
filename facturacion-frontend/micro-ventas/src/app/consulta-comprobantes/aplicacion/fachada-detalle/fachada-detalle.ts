import { Injectable, computed, inject, signal } from '@angular/core';
import { armarPaginaEnMemoria, obtenerHoyEcuador, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { elegirEtapaXml, puedeAnular, validarAnulacion } from '../../dominio/comprobante/comprobante';
import type { CondicionAnulacion } from '../../dominio/comprobante/interfaces/condicion-anulacion';
import type { DatosAnulacion } from '../../dominio/comprobante/interfaces/datos-anulacion';
import type { DetalleComprobante } from '../../dominio/comprobante/interfaces/detalle-comprobante';
import type { EtapaXml } from '../../dominio/comprobante/tipos/etapa-xml';
import type { LineaComprobante } from '../../dominio/comprobante/interfaces/linea-comprobante';
import { armarLineaDeTiempo } from '../../dominio/historial/historial';
import type { Historial } from '../../dominio/historial/interfaces/historial';
import { RUTA_LISTADO } from '../fachada-comprobantes/fachada-comprobantes';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ACCIONES_COMPROBANTE, CATALOGOS_HISTORIAL, CATALOGO_ESTADOS_COMPROBANTE, CATALOGO_TIPOS_COMPROBANTE, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES, LECTURA_HISTORIAL } from '../puertos';
import type { Archivo } from '../interfaces/archivo';
import type { ArchivoTicket } from '../interfaces/archivo-ticket';

export const ERROR_NO_EXISTE = 'El comprobante no existe o no es de la empresa activa.';
export const AVISO_CORREO_REENVIADO = 'Se pidió reenviar el correo. Revisa el historial en unos segundos.';
export const AVISO_REINTENTO = 'Se volvió a mandar el último paso del proceso.';
export const AVISO_CONSULTA_REABIERTA = 'Se reabrió la consulta de autorización en el SRI.';
export const AVISO_ANULADO = 'Anulación registrada.';

const HISTORIAL_VACIO: Historial = { saga: null, envio: null, notificacion: null };

// Caso de uso "detalle de un comprobante": sus datos, lo que pasó después de emitirlo y las acciones de recuperación.
@Injectable()
export class FachadaDetalle extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_COMPROBANTES);
  private readonly lecturaHistorial = inject(LECTURA_HISTORIAL);
  private readonly descarga = inject(DESCARGA_COMPROBANTES);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_COMPROBANTE);

  /** Los tipos de comprobante salen del catálogo de la base de datos, no de una lista en el código. */
  readonly tiposComprobante = new ListaCatalogo(() => this.catalogoTipos.listar());
  private readonly acciones = inject(ACCIONES_COMPROBANTE);
  private readonly catalogoEstados = inject(CATALOGO_ESTADOS_COMPROBANTE);

  readonly estados = new ListaCatalogo(() => this.catalogoEstados.listar());

  private readonly catalogosHistorial = inject(CATALOGOS_HISTORIAL);
  readonly pasos = new ListaCatalogo(() => this.catalogosHistorial.listarPasos());
  readonly estadosPaso = new ListaCatalogo(() => this.catalogosHistorial.listarEstadosPaso());
  readonly estadosEnvio = new ListaCatalogo(() => this.catalogosHistorial.listarEstadosEnvio());
  readonly estadosCorreo = new ListaCatalogo(() => this.catalogosHistorial.listarEstadosCorreo());

  readonly cargando = signal(false);
  readonly errorCarga = signal<string | undefined>(undefined);
  readonly errorHistorial = signal<string | undefined>(undefined);
  readonly comprobante = signal<DetalleComprobante | null>(null);
  readonly historial = signal<Historial>(HISTORIAL_VACIO);
  readonly condicionAnulacion = signal<CondicionAnulacion | null>(null);
  readonly lineaDeTiempo = computed(() =>
    armarLineaDeTiempo(this.historial(), {
      pasos: this.pasos.elementos(), estados: this.estadosPaso.elementos(),
      estadosEnvio: this.estadosEnvio.elementos(), estadosCorreo: this.estadosCorreo.elementos(),
    }),
  );

  /** Las líneas llegan con el comprobante; se muestran y exportan con la misma tabla paginada que los listados. */
  readonly lineas = new FachadaListadoPaginado<LineaComprobante, Record<string, never>>(async (consulta) =>
    armarPaginaEnMemoria(this.comprobante()?.detalles ?? [], consulta),
  );

  volverAlListado(): void {
    this.shell.navegar(RUTA_LISTADO);
  }

  async cargar(id: string): Promise<void> {
    void this.estados.cargar();
    for (const catalogo of [this.pasos, this.estadosPaso, this.estadosEnvio, this.estadosCorreo]) {
      void catalogo.cargar();
    }
    this.cargando.set(true);
    this.errorCarga.set(undefined);
    this.limpiarMensajes();
    this.condicionAnulacion.set(null);
    try {
      const comprobante = await this.lectura.obtener(id);
      this.comprobante.set(comprobante);
      if (!comprobante) {
        this.errorCarga.set(ERROR_NO_EXISTE);
        return;
      }
      await Promise.all([this.lineas.cargar(0), this.cargarHistorial(id), this.cargarCondicionAnulacion(comprobante)]);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  descargarXml(etapa?: EtapaXml): Promise<Archivo | null> {
    const comprobante = this.comprobante();
    return comprobante ? this.descargar(() => this.descarga.descargarXml(comprobante.id, etapa ?? elegirEtapaXml(comprobante))) : Promise.resolve(null);
  }

  descargarRide(): Promise<Archivo | null> {
    const comprobante = this.comprobante();
    return comprobante ? this.descargar(() => this.descarga.descargarRide(comprobante.id)) : Promise.resolve(null);
  }

  descargarTicket(): Promise<ArchivoTicket | null> {
    const comprobante = this.comprobante();
    return comprobante ? this.descargar(() => this.descarga.descargarTicket(comprobante.id)) : Promise.resolve(null);
  }

  reenviarCorreo(): Promise<boolean> {
    return this.actuar(AVISO_CORREO_REENVIADO, (id) => this.acciones.reenviarCorreo(id));
  }

  reintentar(): Promise<boolean> {
    return this.actuar(AVISO_REINTENTO, (id) => this.acciones.reintentar(id));
  }

  reabrirConsulta(): Promise<boolean> {
    return this.actuar(AVISO_CONSULTA_REABIERTA, (id) => this.acciones.reabrirConsulta(id));
  }

  async anular(datos: DatosAnulacion, hoy: string = obtenerHoyEcuador()): Promise<boolean> {
    const errores = validarAnulacion(datos, hoy, this.condicionAnulacion());
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.actuar(AVISO_ANULADO, (id) => this.acciones.anular(id, datos));
  }

  /** Sin la condición, la pantalla deja intentar y el servidor decide. */
  private async cargarCondicionAnulacion(comprobante: DetalleComprobante): Promise<void> {
    if (!puedeAnular(comprobante)) {
      return;
    }
    try {
      this.condicionAnulacion.set(await this.acciones.consultarAnulacion(comprobante.id));
    } catch {
      this.condicionAnulacion.set(null);
    }
  }

  /** Tras cada acción se vuelven a leer el comprobante y su historial: el estado lo decide el servidor. */
  private async actuar(aviso: string, accion: (id: string) => Promise<void>): Promise<boolean> {
    const comprobante = this.comprobante();
    if (!comprobante) {
      return false;
    }
    return this.ejecutar(aviso, async () => {
      await accion(comprobante.id);
      const actualizado = await this.lectura.obtener(comprobante.id);
      this.comprobante.set(actualizado);
      await this.cargarHistorial(comprobante.id);
    });
  }

  /** El historial viene de otros tres servicios: si alguno falla, el detalle se muestra igual. */
  private async cargarHistorial(id: string): Promise<void> {
    this.errorHistorial.set(undefined);
    try {
      this.historial.set(await this.lecturaHistorial.obtener(id));
    } catch (error) {
      this.historial.set(HISTORIAL_VACIO);
      this.errorHistorial.set(obtenerMensajeDeError(error));
    }
  }

  private async descargar<T extends Archivo>(obtener: () => Promise<T>): Promise<T | null> {
    this.limpiarMensajes();
    try {
      return await obtener();
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
      return null;
    }
  }
}
