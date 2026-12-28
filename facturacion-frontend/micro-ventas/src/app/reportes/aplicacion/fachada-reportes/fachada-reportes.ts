import { Injectable, inject, signal } from '@angular/core';
import { obtenerHoyEcuador, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { REPORTES, buscarReporte } from '../../dominio/catalogo-reportes/catalogo-reportes';
import { armarFiltrosIniciales, validarFiltros } from '../../dominio/reporte/reporte';
import type { Establecimiento } from '../../dominio/sede/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/sede/interfaces/punto-emision';
import { buscarEstablecimiento } from '../../dominio/sede/sede';
import type { DefinicionReporte } from '../../dominio/reporte/interfaces/definicion-reporte';
import type { FiltrosReporte } from '../../dominio/reporte/interfaces/filtros-reporte';
import { CATALOGO_AGRUPACIONES, CATALOGO_TIPOS_COMPROBANTE, LECTURA_REPORTES, LECTURA_SEDES, SHELL } from '../puertos';
import type { FilaReporte } from '../tipos/fila-reporte';

// Caso de uso "consultar un reporte": se elige cuál, se indican sus filtros y la API devuelve una página a la vez
// (la tabla común pagina y exporta). Todos los reportes los sirve este mismo caso de uso.
@Injectable()
export class FachadaReportes {
  private readonly lectura = inject(LECTURA_REPORTES);
  private readonly shell = inject(SHELL);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_COMPROBANTE);
  private readonly sedes = inject(LECTURA_SEDES);
  private readonly catalogoAgrupaciones = inject(CATALOGO_AGRUPACIONES);

  readonly agrupaciones = new ListaCatalogo(() => this.catalogoAgrupaciones.listar());

  /** Los tipos de comprobante salen del catálogo de la base de datos, no de una lista en el código. */
  readonly tiposComprobante = new ListaCatalogo(() => this.catalogoTipos.listar());
  /** Establecimientos y puntos de emisión de la empresa: los filtros de sede se eligen de esta lista, no se escriben. */
  readonly establecimientos = signal<readonly Establecimiento[]>([]);
  readonly puntos = signal<readonly PuntoEmision[]>([]);
  readonly errorSedes = signal<string | undefined>(undefined);
  readonly definicion = signal<DefinicionReporte>(REPORTES[0]);
  /** Hasta que se consulta no hay tabla que mostrar: elegir un reporte no llama a la API. */
  readonly consultado = signal(false);
  /** Lo que la pantalla rechaza antes de llamar a la API (fechas, códigos); los errores de la API los muestra la tabla. */
  readonly errorFiltros = signal<string | undefined>(undefined);
  /** Total que acompaña al reporte (valor del inventario); null si el reporte elegido no tiene. */
  readonly total = signal<number | null>(null);

  readonly listado = new FachadaListadoPaginado<FilaReporte, FiltrosReporte>(
    (consulta, filtros) => this.lectura.listar(this.definicion(), filtros, consulta),
    armarFiltrosIniciales(obtenerHoyEcuador()),
    { conTotales: true },
  );

  async cargarSedes(): Promise<void> {
    this.errorSedes.set(undefined);
    void this.agrupaciones.cargar();
    try {
      this.establecimientos.set(await this.sedes.listarEstablecimientos());
    } catch (error) {
      this.errorSedes.set(obtenerMensajeDeError(error));
    }
  }

  /** Carga los puntos de emisión del establecimiento elegido por su código; sin establecimiento no hay puntos. */
  async elegirEstablecimiento(codigo: string): Promise<void> {
    this.puntos.set([]);
    const establecimiento = buscarEstablecimiento(this.establecimientos(), codigo);
    if (!establecimiento) {
      return;
    }
    try {
      this.puntos.set(await this.sedes.listarPuntos(establecimiento.id));
    } catch (error) {
      this.errorSedes.set(obtenerMensajeDeError(error));
    }
  }

  /** Cambia de reporte y limpia lo que había: cada uno tiene sus columnas. */
  elegir(id: string): void {
    const definicion = buscarReporte(id);
    if (definicion === undefined) {
      return;
    }
    this.definicion.set(definicion);
    this.consultado.set(false);
    this.total.set(null);
    this.errorFiltros.set(undefined);
  }

  async consultar(filtros: FiltrosReporte): Promise<boolean> {
    const errores = validarFiltros(this.definicion(), filtros);
    this.errorFiltros.set(errores.length > 0 ? errores.join(' ') : undefined);
    if (errores.length > 0) {
      return false;
    }
    this.consultado.set(true);
    await this.listado.aplicarFiltros(filtros);
    if (this.listado.error() !== undefined) {
      return false;
    }
    return this.leerTotal(filtros);
  }

  private async leerTotal(filtros: FiltrosReporte): Promise<boolean> {
    try {
      this.total.set(await this.lectura.obtenerTotal(this.definicion(), filtros));
      return true;
    } catch (error) {
      this.total.set(null);
      this.errorFiltros.set(obtenerMensajeDeError(error));
      return false;
    }
  }

  mostrarMigas(etiqueta: string | null): void {
    this.shell.ponerMigas(etiqueta ? [{ label: etiqueta }] : []);
  }
}
