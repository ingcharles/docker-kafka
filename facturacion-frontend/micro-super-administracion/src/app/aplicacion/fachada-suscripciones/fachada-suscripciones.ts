import { Injectable, inject, signal } from '@angular/core';
import { armarPaginaEnMemoria, convertirAElementosCatalogo, obtenerHoyEcuador, obtenerMensajeDeError, recorrerPaginas, type ElementoCatalogo } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import type { EmpresaRegistrada } from '../../dominio/empresas/interfaces/empresa-registrada';
import type { EmisorPlanes } from '../../dominio/suscripciones/interfaces/emisor-planes';
import type { FiltroPagos } from '../../dominio/suscripciones/interfaces/filtro-pagos';
import type { FiltroSuscripciones } from '../../dominio/suscripciones/interfaces/filtro-suscripciones';
import type { NuevaSuscripcion } from '../../dominio/suscripciones/interfaces/nueva-suscripcion';
import type { NuevoPago } from '../../dominio/suscripciones/interfaces/nuevo-pago';
import type { PagoSuscripcion } from '../../dominio/suscripciones/interfaces/pago-suscripcion';
import type { Suscripcion } from '../../dominio/suscripciones/interfaces/suscripcion';
import { validarNuevaSuscripcion, validarPago } from '../../dominio/suscripciones/suscripciones';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS, REPOSITORIO_SUSCRIPCIONES } from '../puertos';

const EMPRESAS_POR_PAGINA = 10;
const CATALOGO_PLAN = 'plan';
const CATALOGO_FORMA_PAGO = 'forma_pago';
const COLUMNA_CODIGO = 'codigo';
const COLUMNA_DESCRIPCION = 'descripcion';
const COLUMNA_CATEGORIA = 'categoria';

export const AVISO_SUSCRIPCION_CREADA = 'Suscripción registrada. Queda activa al completar el pago.';
export const AVISO_PAGO_REGISTRADO = 'Pago registrado. Si cubrió el total, la suscripción quedó activa y se emitió su factura.';
export const AVISO_SUSCRIPCION_ANULADA = 'Suscripción anulada. Si ya tenía factura, anúlala ante el SRI aparte.';
export const AVISO_EMISOR_GUARDADO = 'Empresa que factura los planes guardada.';

// Caso de uso "vender planes": suscripciones, sus pagos y la empresa que los factura. Solo el super administrador.
@Injectable()
export class FachadaSuscripciones extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_SUSCRIPCIONES);
  private readonly repositorioEmpresas = inject(REPOSITORIO_EMPRESAS);
  private readonly catalogos = inject(REPOSITORIO_CATALOGOS_SRI);

  readonly listado = new FachadaListadoPaginado<Suscripcion, FiltroSuscripciones>(
    (consulta, filtros) => this.repositorio.listar(consulta, filtros),
  );
  /** Solo los planes activos: un plan dado de baja no se vende. */
  readonly planes = new ListaCatalogo(() => this.listarPlanes());
  readonly formasPago = new ListaCatalogo(() => this.listarFormasPago());
  /** Las empresas cargadas hasta ahora: los selectores piden más al llegar al final. */
  readonly empresas = signal<readonly EmpresaRegistrada[]>([]);
  readonly hayMasEmpresas = signal(false);
  readonly cargandoEmpresas = signal(false);
  readonly errorEmpresas = signal<string | undefined>(undefined);
  private paginasEmpresas = 0;
  /** Los de la empresa elegida en el alta; vacío sin empresa. */
  readonly establecimientos = signal<readonly string[]>([]);
  private empresaElegida = '';
  /** La API los entrega todos juntos; la tabla los pagina. */
  readonly pagos = new FachadaListadoPaginado<PagoSuscripcion, FiltroPagos>(
    async (consulta, { suscripcionId }) => armarPaginaEnMemoria(await this.repositorio.listarPagos(suscripcionId), consulta),
  );
  readonly emisor = signal<EmisorPlanes | null>(null);

  cargarEmpresas(): Promise<void> {
    return this.pedirEmpresas(0);
  }

  async cargarMasEmpresas(): Promise<void> {
    if (this.hayMasEmpresas() && !this.cargandoEmpresas()) {
      await this.pedirEmpresas(this.paginasEmpresas);
    }
  }

  /** La empresa ya elegida puede no estar en las primeras páginas: se piden las siguientes hasta tenerla. */
  async cargarHastaEmpresa(ruc: string): Promise<void> {
    while (this.hayMasEmpresas() && !this.cargandoEmpresas() && !this.empresas().some((empresa) => empresa.ruc === ruc)) {
      await this.cargarMasEmpresas();
      if (this.errorEmpresas()) {
        return;
      }
    }
  }

  private async pedirEmpresas(pagina: number): Promise<void> {
    this.cargandoEmpresas.set(true);
    this.errorEmpresas.set(undefined);
    try {
      const respuesta = await this.repositorioEmpresas.listar({ page: pagina, limit: EMPRESAS_POR_PAGINA });
      this.empresas.update((cargadas) => (pagina === 0 ? respuesta.items : [...cargadas, ...respuesta.items]));
      this.paginasEmpresas = pagina + 1;
      this.hayMasEmpresas.set(this.paginasEmpresas < respuesta.totalPages);
    } catch (error) {
      this.errorEmpresas.set(obtenerMensajeDeError(error));
    } finally {
      this.cargandoEmpresas.set(false);
    }
  }

  async cargarEmisor(): Promise<void> {
    await this.consultar(async () => this.emisor.set(await this.repositorio.obtenerEmisor()));
  }

  async cargarEstablecimientos(ruc: string): Promise<void> {
    this.empresaElegida = ruc;
    this.establecimientos.set([]);
    if (ruc === '') {
      return;
    }
    await this.consultar(async () => {
      const codigos = await this.repositorio.listarEstablecimientos(ruc);
      // Si entretanto se eligió otra empresa, esta respuesta ya no sirve.
      if (ruc === this.empresaElegida) {
        this.establecimientos.set(codigos);
      }
    });
  }

  async crear(datos: NuevaSuscripcion): Promise<boolean> {
    const errores = validarNuevaSuscripcion(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutarYRecargar(AVISO_SUSCRIPCION_CREADA, () => this.repositorio.crear(datos));
  }

  async registrarPago(suscripcion: Suscripcion, pago: NuevoPago): Promise<boolean> {
    const errores = validarPago(pago, suscripcion.saldo, obtenerHoyEcuador());
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutarYRecargar(AVISO_PAGO_REGISTRADO, () => this.repositorio.registrarPago(suscripcion.id, pago));
  }

  async anular(id: string): Promise<boolean> {
    return this.ejecutarYRecargar(AVISO_SUSCRIPCION_ANULADA, () => this.repositorio.anular(id));
  }

  async guardarEmisor(emisor: EmisorPlanes): Promise<boolean> {
    const guardado = await this.ejecutar(AVISO_EMISOR_GUARDADO, () => this.repositorio.guardarEmisor(emisor));
    if (guardado) {
      this.emisor.set(emisor);
    }
    return guardado;
  }

  private async ejecutarYRecargar(aviso: string, accion: () => Promise<void>): Promise<boolean> {
    const hecho = await this.ejecutar(aviso, accion);
    if (hecho) {
      await this.listado.cargar();
    }
    return hecho;
  }

  private async consultar(lectura: () => Promise<void>): Promise<void> {
    try {
      await lectura();
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  private async listarPlanes(): Promise<readonly ElementoCatalogo[]> {
    const filas = await recorrerPaginas((consulta) => this.catalogos.listarFilas(CATALOGO_PLAN, consulta, { activo: true }));
    return filas.map((fila) => ({
      valor: String(fila[COLUMNA_CODIGO]),
      texto: `${String(fila[COLUMNA_CATEGORIA])} · ${String(fila[COLUMNA_DESCRIPCION])}`,
    }));
  }

  private async listarFormasPago(): Promise<readonly ElementoCatalogo[]> {
    const filas = await recorrerPaginas((consulta) => this.catalogos.listarFilas(CATALOGO_FORMA_PAGO, consulta, { activo: true }));
    return convertirAElementosCatalogo(filas, COLUMNA_CODIGO, COLUMNA_DESCRIPCION);
  }
}
