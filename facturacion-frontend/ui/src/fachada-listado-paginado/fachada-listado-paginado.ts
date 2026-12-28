import { computed, DestroyRef, inject, signal } from '@angular/core';
import {
  convertirACsv,
  LIMITE_POR_DEFECTO,
  obtenerMensajeDeError,
  PRIMERA_PAGINA,
  recorrerPaginas,
  resumirPagina,
  type ColumnaCsv,
  type ConsultaPagina,
  type Pagina,
} from '@facturacion-frontend/comun';
import { EVENTO_EMPRESA_CAMBIADA } from '../nucleo/puente-navegador';
import type { CargarPagina } from './tipos/cargar-pagina';
import type { OpcionesListado } from './interfaces/opciones-listado';
import type { AvanceExportacion } from './interfaces/avance-exportacion';

const ASCENDENTE = 'asc';
const DESCENDENTE = 'desc';
const SEPARADOR_ORDEN = ',';

/**
 * Estado y casos de uso comunes de todo listado paginado (consulta, paginador, orden, filtros y exportación). Cada
 * pantalla le entrega solo la función que llama a su API; no repite la paginación ni la exportación.
 */
export class FachadaListadoPaginado<T, F = Record<string, never>> {
  readonly pagina = signal<Pagina<T> | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | undefined>(undefined);
  readonly limite = signal(LIMITE_POR_DEFECTO);
  readonly orden = signal<string | undefined>(undefined);
  readonly filtros = signal<F>({} as F);
  /** Todas las filas que cumplen los filtros, para los totales; `null` si el listado no los pide o aún no llegan. */
  readonly filasTotales = signal<readonly T[] | null>(null);
  readonly exportando = signal(false);
  readonly avanceExportacion = signal<AvanceExportacion | null>(null);

  readonly items = computed(() => this.pagina()?.items ?? []);
  readonly resumen = computed(() => {
    const pagina = this.pagina();
    return pagina ? resumirPagina(pagina) : null;
  });

  private secuencia = 0;
  private readonly conTotales: boolean;
  private cancelacion: AbortController | null = null;

  constructor(
    private readonly cargarPagina: CargarPagina<T, F>,
    filtrosIniciales?: F,
    opciones: OpcionesListado = {},
  ) {
    if (filtrosIniciales !== undefined) {
      this.filtros.set(filtrosIniciales);
    }
    this.limite.set(opciones.limite ?? LIMITE_POR_DEFECTO);
    this.orden.set(opciones.orden);
    this.conTotales = opciones.conTotales ?? false;
    this.recargarAlCambiarDeEmpresa();
  }

  async cargar(page: number = PRIMERA_PAGINA): Promise<void> {
    const actual = ++this.secuencia;
    this.cargando.set(true);
    this.error.set(undefined);
    try {
      const pagina = await this.cargarPagina(this.armarConsulta(page), this.filtros());
      if (actual === this.secuencia) {
        this.pagina.set(pagina);
        await this.reunirFilasTotales(pagina, actual);
      }
    } catch (error) {
      if (actual === this.secuencia) {
        this.error.set(obtenerMensajeDeError(error));
      }
    } finally {
      if (actual === this.secuencia) {
        this.cargando.set(false);
      }
    }
  }

  siguiente(): Promise<void> {
    return this.resumen()?.haySiguiente ? this.cargar((this.pagina()?.page ?? PRIMERA_PAGINA) + 1) : Promise.resolve();
  }

  anterior(): Promise<void> {
    return this.resumen()?.hayAnterior ? this.cargar((this.pagina()?.page ?? PRIMERA_PAGINA) - 1) : Promise.resolve();
  }

  cambiarLimite(limite: number): Promise<void> {
    this.limite.set(limite);
    return this.cargar(PRIMERA_PAGINA);
  }

  /** Ordena por el campo; pedirlo otra vez invierte el sentido. */
  ordenarPor(campo: string): Promise<void> {
    const [campoActual, sentido] = (this.orden() ?? '').split(SEPARADOR_ORDEN);
    const nuevoSentido = campoActual === campo && sentido === ASCENDENTE ? DESCENDENTE : ASCENDENTE;
    this.orden.set(`${campo}${SEPARADOR_ORDEN}${nuevoSentido}`);
    return this.cargar(PRIMERA_PAGINA);
  }

  /** Sentido del orden de un campo, para mostrar la flecha (`null` si no es el campo ordenado). */
  sentidoDe(campo: string): 'asc' | 'desc' | null {
    const [campoActual, sentido] = (this.orden() ?? '').split(SEPARADOR_ORDEN);
    if (campoActual !== campo) {
      return null;
    }
    return sentido === DESCENDENTE ? DESCENDENTE : ASCENDENTE;
  }

  aplicarFiltros(filtros: F): Promise<void> {
    this.filtros.set(filtros);
    return this.cargar(PRIMERA_PAGINA);
  }

  /**
   * Baja todas las páginas del listado actual (mismos filtros y orden), de 200 en 200, y arma el CSV. Devuelve `null`
   * si se cancela o falla (el motivo queda en `error`).
   */
  async exportarCsv(columnas: readonly ColumnaCsv<T>[]): Promise<string | null> {
    this.cancelacion = new AbortController();
    this.exportando.set(true);
    this.error.set(undefined);
    this.avanceExportacion.set({ descargados: 0, total: this.pagina()?.total ?? 0 });
    try {
      const filas = await recorrerPaginas<T>((consulta) => this.cargarPagina(consulta, this.filtros()), {
        ...(this.orden() ? { sort: this.orden() } : {}),
        senal: this.cancelacion.signal,
        alProgresar: (descargados, total) => this.avanceExportacion.set({ descargados, total }),
      });
      return convertirACsv(columnas, filas);
    } catch (error) {
      if (!this.cancelacion.signal.aborted) {
        this.error.set(obtenerMensajeDeError(error));
      }
      return null;
    } finally {
      this.exportando.set(false);
      this.avanceExportacion.set(null);
      this.cancelacion = null;
    }
  }

  cancelarExportacion(): void {
    this.cancelacion?.abort();
  }

  /** Si cambia la empresa activa, lo que se ve es de la anterior: se vuelve a pedir desde la primera página. */
  private recargarAlCambiarDeEmpresa(): void {
    if (typeof window === 'undefined') {
      return;
    }
    const alCambiar = (): void => {
      if (this.pagina() !== null) {
        void this.cargar(PRIMERA_PAGINA);
      }
    };
    window.addEventListener(EVENTO_EMPRESA_CAMBIADA, alCambiar);
    try {
      inject(DestroyRef).onDestroy(() => window.removeEventListener(EVENTO_EMPRESA_CAMBIADA, alCambiar));
    } catch {
      // Fuera de un contexto de inyección (pruebas): no hay quién lo destruya.
    }
  }

  /** La primera página trae una consulta nueva (filtros, orden o empresa): ahí se vuelven a reunir las filas. */
  private async reunirFilasTotales(pagina: Pagina<T>, actual: number): Promise<void> {
    if (!this.conTotales || pagina.page !== PRIMERA_PAGINA) {
      return;
    }
    this.filasTotales.set(null);
    const filas = pagina.total <= pagina.items.length ? pagina.items : await recorrerPaginas<T>((consulta) => this.cargarPagina(consulta, this.filtros()));
    if (actual === this.secuencia) {
      this.filasTotales.set(filas);
    }
  }

  private armarConsulta(page: number): ConsultaPagina {
    const orden = this.orden();
    return { page, limit: this.limite(), ...(orden ? { sort: orden } : {}) };
  }
}

