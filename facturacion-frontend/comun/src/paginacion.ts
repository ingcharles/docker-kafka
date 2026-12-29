import type { Pagina } from './interfaces/pagina';
import type { ConsultaPagina } from './interfaces/consulta-pagina';
import type { ObtenerPagina } from './tipos/obtener-pagina';
import type { OpcionesRecorrido } from './interfaces/opciones-recorrido';
import type { ColumnaCsv } from './interfaces/columna-csv';
// Paginación común de todos los listados y exportaciones: la API responde siempre { items, page, limit, total, totalPages }
// (el total va en el cuerpo, nunca en cabeceras) y el servidor corta la página en la base de datos.

export const LIMITE_POR_DEFECTO = 10;
export const LIMITE_MAXIMO = 200;
export const PRIMERA_PAGINA = 0;

const SEPARADOR_CSV = ',';
const COMILLAS_CSV = '"';
const SALTO_CSV = '\r\n';
const MARCA_UTF8 = '﻿';
/** Inicios con los que una hoja de cálculo toma la celda como fórmula. */
const INICIO_DE_FORMULA = /^[=+\-@\t\r]/;
const NUMERO = /^-?\d+([.,]\d+)?$/;
const PREFIJO_DE_TEXTO = "'";

/** Deja la consulta dentro de lo que la API acepta (página ≥ 0, límite entre 1 y 200). */
export function normalizarConsulta(consulta: Partial<ConsultaPagina>): ConsultaPagina {
  const page = Math.max(PRIMERA_PAGINA, Math.trunc(consulta.page ?? PRIMERA_PAGINA));
  const limit = Math.min(LIMITE_MAXIMO, Math.max(1, Math.trunc(consulta.limit ?? LIMITE_POR_DEFECTO)));
  return consulta.sort ? { page, limit, sort: consulta.sort } : { page, limit };
}

/**
 * Una página de una lista que ya está en memoria (p. ej. las líneas de un comprobante que llegaron con él), con la
 * misma forma que responde la API: así se muestra y exporta con la misma tabla paginada. No ordena.
 */
export function armarPaginaEnMemoria<T>(elementos: readonly T[], consulta: Partial<ConsultaPagina>): Pagina<T> {
  const { page, limit } = normalizarConsulta(consulta);
  const inicio = page * limit;
  return {
    items: elementos.slice(inicio, inicio + limit),
    page,
    limit,
    total: elementos.length,
    totalPages: Math.ceil(elementos.length / limit),
  };
}

/** Arma `page`, `limit` y `sort` más los filtros que tengan valor (los vacíos no se envían). */
export function armarParametros(
  consulta: Partial<ConsultaPagina>,
  filtros: Record<string, string | number | boolean | null | undefined> = {},
): URLSearchParams {
  const normalizada = normalizarConsulta(consulta);
  const parametros = new URLSearchParams({ page: String(normalizada.page), limit: String(normalizada.limit) });
  if (normalizada.sort) {
    parametros.set('sort', normalizada.sort);
  }
  for (const [nombre, valor] of Object.entries(filtros)) {
    if (valor !== undefined && valor !== null && valor !== '') {
      parametros.set(nombre, String(valor));
    }
  }
  return parametros;
}

/** Rango mostrado y si existe la página anterior o la siguiente (para el paginador). */
export function resumirPagina(pagina: Pagina<unknown>): {
  hayAnterior: boolean;
  haySiguiente: boolean;
  desde: number;
  hasta: number;
} {
  const inicio = pagina.page * pagina.limit;
  return {
    hayAnterior: pagina.page > PRIMERA_PAGINA,
    haySiguiente: pagina.page + 1 < pagina.totalPages,
    desde: pagina.total === 0 ? 0 : inicio + 1,
    hasta: Math.min(pagina.total, inicio + pagina.items.length),
  };
}

/**
 * Baja todas las páginas de un listado (para exportar), de 200 en 200, una tras otra. Se detiene al cancelar la señal.
 * Lo que se exporta es lo que la API devuelve página por página; el servidor no genera archivos.
 */
export async function recorrerPaginas<T>(obtener: ObtenerPagina<T>, opciones: OpcionesRecorrido = {}): Promise<T[]> {
  const acumulado: T[] = [];
  let page = PRIMERA_PAGINA;
  let totalPages = 1;
  while (page < totalPages) {
    if (opciones.senal?.aborted) {
      throw new DOMException('Exportación cancelada', 'AbortError');
    }
    const consulta: ConsultaPagina = { page, limit: LIMITE_MAXIMO, ...(opciones.sort ? { sort: opciones.sort } : {}) };
    const pagina = await obtener(consulta);
    acumulado.push(...pagina.items);
    totalPages = pagina.totalPages;
    opciones.alProgresar?.(acumulado.length, pagina.total);
    page += 1;
  }
  return acumulado;
}

/** CSV con BOM UTF-8 (Excel lo abre con tildes) y valores escapados; las fechas salen en ISO. */
export function convertirACsv<T>(columnas: readonly ColumnaCsv<T>[], filas: readonly T[]): string {
  const encabezado = columnas.map((columna) => escaparValorCsv(columna.titulo)).join(SEPARADOR_CSV);
  const cuerpo = filas.map((fila) => columnas.map((columna) => escaparValorCsv(columna.valor(fila))).join(SEPARADOR_CSV));
  return MARCA_UTF8 + [encabezado, ...cuerpo].join(SALTO_CSV) + SALTO_CSV;
}

export function escaparValorCsv(valor: unknown): string {
  if (valor === null || valor === undefined) {
    return '';
  }
  const texto = neutralizarFormula(valor instanceof Date ? valor.toISOString() : String(valor));
  const requiereComillas = /[",\r\n]/.test(texto);
  return requiereComillas ? COMILLAS_CSV + texto.replaceAll(COMILLAS_CSV, COMILLAS_CSV + COMILLAS_CSV) + COMILLAS_CSV : texto;
}

/** Antepone un apóstrofo a lo que Excel ejecutaría como fórmula; los números negativos no cambian. */
function neutralizarFormula(texto: string): string {
  return INICIO_DE_FORMULA.test(texto) && !NUMERO.test(texto) ? PREFIJO_DE_TEXTO + texto : texto;
}
