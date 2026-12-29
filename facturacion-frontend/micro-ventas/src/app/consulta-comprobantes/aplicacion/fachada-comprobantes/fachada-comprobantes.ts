import { Injectable, inject } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { elegirEtapaXml } from '../../dominio/comprobante/comprobante';
import type { FiltrosComprobantes } from '../../dominio/comprobante/interfaces/filtros-comprobantes';
import type { ResumenComprobante } from '../../dominio/comprobante/interfaces/resumen-comprobante';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ACCIONES_COMPROBANTE, CATALOGO_ESTADOS_COMPROBANTE, CATALOGO_TIPOS_COMPROBANTE, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES } from '../puertos';
import type { Archivo } from '../interfaces/archivo';
import type { ArchivoTicket } from '../interfaces/archivo-ticket';

const ORDEN = 'fechaEmision,desc';
export const RUTA_LISTADO = 'comprobantes';
/** Máximo de correos que la API reenvía por llamada (1 a 500); si quedan más, se vuelve a pulsar. */
export const LIMITE_REENVIO_MASIVO = 100;
export const AVISO_SIN_CORREOS_FALLIDOS = 'No hay correos fallidos que reenviar.';

export function armarAvisoReenvioMasivo(solicitados: number): string {
  return solicitados === 0
    ? AVISO_SIN_CORREOS_FALLIDOS
    : `Se mandaron a reenviar ${solicitados} correo(s). Revisa el estado de los comprobantes en unos segundos.`;
}

// Caso de uso "consultar comprobantes": listado con filtros (los filtra la API), descargas y abrir el detalle.
@Injectable()
export class FachadaComprobantes extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_COMPROBANTES);
  private readonly descarga = inject(DESCARGA_COMPROBANTES);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_COMPROBANTE);
  private readonly acciones = inject(ACCIONES_COMPROBANTE);
  private readonly catalogoEstados = inject(CATALOGO_ESTADOS_COMPROBANTE);

  readonly estados = new ListaCatalogo(() => this.catalogoEstados.listar());

  /** Los tipos de comprobante salen del catálogo de la base de datos, no de una lista en el código. */
  readonly tiposComprobante = new ListaCatalogo(() => this.catalogoTipos.listar());

  readonly comprobantes = new FachadaListadoPaginado<ResumenComprobante, FiltrosComprobantes>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN },
  );

  cargar(): Promise<void> {
    void this.estados.cargar();
    return this.comprobantes.cargar(0);
  }

  filtrar(filtros: FiltrosComprobantes): Promise<void> {
    return this.comprobantes.aplicarFiltros(filtros);
  }

  /** Pide reenviar los correos de las notificaciones fallidas de la empresa (correos reales, hasta el límite por llamada). */
  async reenviarCorreosFallidos(): Promise<boolean> {
    let solicitados = 0;
    const reenviados = await this.ejecutar('', async () => {
      solicitados = await this.acciones.reenviarCorreosFallidos(LIMITE_REENVIO_MASIVO);
    });
    if (reenviados) {
      this.aviso.set(armarAvisoReenvioMasivo(solicitados));
    }
    return reenviados;
  }

  abrir(comprobante: ResumenComprobante): void {
    this.shell.navegar(`${RUTA_LISTADO}/${comprobante.id}`);
  }

  /** El XML más avanzado que tenga (autorizado o generado). null si falló: el motivo queda en errorAccion. */
  descargarXml(comprobante: ResumenComprobante): Promise<Archivo | null> {
    return this.descargar(() => this.descarga.descargarXml(comprobante.id, elegirEtapaXml(comprobante)));
  }

  descargarRide(comprobante: ResumenComprobante): Promise<Archivo | null> {
    return this.descargar(() => this.descarga.descargarRide(comprobante.id));
  }

  descargarTicket(comprobante: ResumenComprobante): Promise<ArchivoTicket | null> {
    return this.descargar(() => this.descarga.descargarTicket(comprobante.id));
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
