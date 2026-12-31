import { Injectable, inject, signal } from '@angular/core';
import { armarPaginaEnMemoria, convertirAElementosCatalogo, obtenerMensajeDeError, recorrerPaginas, type ElementoCatalogo } from '@facturacion-frontend/comun';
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
  readonly empresas = signal<readonly EmpresaRegistrada[]>([]);
  /** La API los entrega todos juntos; la tabla los pagina. */
  readonly pagos = new FachadaListadoPaginado<PagoSuscripcion, FiltroPagos>(
    async (consulta, { suscripcionId }) => armarPaginaEnMemoria(await this.repositorio.listarPagos(suscripcionId), consulta),
  );
  readonly emisor = signal<EmisorPlanes | null>(null);

  async cargarEmpresas(): Promise<void> {
    await this.consultar(async () => this.empresas.set(await recorrerPaginas((consulta) => this.repositorioEmpresas.listar(consulta))));
  }

  async cargarEmisor(): Promise<void> {
    await this.consultar(async () => this.emisor.set(await this.repositorio.obtenerEmisor()));
  }

  async crear(datos: NuevaSuscripcion): Promise<boolean> {
    const errores = validarNuevaSuscripcion(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutarYRecargar(AVISO_SUSCRIPCION_CREADA, () => this.repositorio.crear(datos));
  }

  async registrarPago(suscripcion: Suscripcion, pago: NuevoPago): Promise<boolean> {
    const errores = validarPago(pago, suscripcion.saldo);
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
