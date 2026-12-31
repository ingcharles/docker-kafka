import { CategoriaPlan } from './enums/categoria-plan';
import { PeriodicidadPlan } from './enums/periodicidad-plan';
import type { ColumnaCatalogo } from './interfaces/columna-catalogo';
import type { OpcionReferencia } from './interfaces/opcion-referencia';
import type { ReferenciaCatalogo } from './interfaces/referencia-catalogo';
import type { FilaCatalogo } from './tipos/fila-catalogo';
// Catálogos del SRI (globales a la plataforma): descripción de sus columnas y armado de las filas (sin Angular ni HTTP).

/** Columna que da de baja o reactiva una fila (la API no borra: el histórico la necesita). */
export const COLUMNA_ACTIVO = 'activo';

const SEPARADOR_PALABRAS = '_';
const TEXTO_SI = 'Sí';
const TEXTO_NO = 'No';
const VALOR_SI = 'true';
const VALOR_NO = 'false';

// Los nombres de columna y de catálogo vienen de la API sin tildes; solo estas palabras las llevan al mostrarse.
const PALABRAS_CON_TILDE: Readonly<Record<string, string>> = {
  categoria: 'categoría',
  codigo: 'código',
  descripcion: 'descripción',
  identificacion: 'identificación',
  retencion: 'retención',
};

/** `vigente_desde` → «Vigente desde»; `descripcion` → «Descripción». */
export function describirNombre(nombre: string): string {
  const texto = nombre.split(SEPARADOR_PALABRAS).map((palabra) => PALABRAS_CON_TILDE[palabra] ?? palabra).join(' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function describirValor(columna: ColumnaCatalogo, valor: unknown): string {
  if (valor === null || valor === undefined) {
    return '';
  }
  if (columna.tipo === 'BOOLEANO') {
    return valor === true ? TEXTO_SI : TEXTO_NO;
  }
  return String(valor);
}

/** Los decimales se alinean a la derecha; una referencia a otro catálogo muestra texto aunque su código sea numérico. */
export function esColumnaNumerica(columna: ColumnaCatalogo): boolean {
  return columna.tipo === 'DECIMAL' && !columna.referencia;
}

/** Valores iniciales del formulario: los de la fila al editar, o los por defecto de la API al crear. Todo como texto. */
export function armarValoresIniciales(columnas: readonly ColumnaCatalogo[], fila: FilaCatalogo | null): Record<string, string> {
  return Object.fromEntries(
    columnas.map((columna) => {
      const valor = fila === null ? columna.valorPorDefecto : fila[columna.nombre];
      return [columna.nombre, valor === null || valor === undefined ? '' : String(valor)];
    }),
  );
}

/** Cuerpo para la API: los vacíos se omiten (la API aplica el valor por defecto) y los booleanos viajan como booleanos. */
export function armarCuerpo(columnas: readonly ColumnaCatalogo[], valores: Readonly<Record<string, string>>): Record<string, unknown> {
  const cuerpo: Record<string, unknown> = {};
  for (const columna of columnas) {
    const texto = (valores[columna.nombre] ?? '').trim();
    if (texto === '') {
      continue;
    }
    cuerpo[columna.nombre] = columna.tipo === 'BOOLEANO' ? texto === VALOR_SI : texto;
  }
  return cuerpo;
}

/** Una columna se exige si es requerida o clave y el servidor no le pone un valor por defecto. */
export function esColumnaObligatoria(columna: ColumnaCatalogo): boolean {
  return (columna.requerido || columna.clave) && (columna.valorPorDefecto ?? null) === null;
}

/** Nombres de las columnas obligatorias que quedaron vacías (las que tienen valor por defecto no cuentan). */
export function buscarFaltantes(columnas: readonly ColumnaCatalogo[], valores: Readonly<Record<string, string>>): string[] {
  return columnas
    .filter(esColumnaObligatoria)
    .filter((columna) => (valores[columna.nombre] ?? '').trim() === '')
    .map((columna) => columna.nombre);
}

/** Valores de las columnas clave de una fila: con ellos la API la identifica. */
export function extraerClaves(columnas: readonly ColumnaCatalogo[], fila: FilaCatalogo): Record<string, unknown> {
  return Object.fromEntries(columnas.filter((columna) => columna.clave).map((columna) => [columna.nombre, fila[columna.nombre]]));
}

/** Las opciones de una columna que apunta a otro catálogo: «código · nombre», sin repetir códigos de periodos distintos. */
/** Las columnas que no apuntan a otro catálogo pero solo admiten los valores de un enum. */
const LISTAS_FIJAS: Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, string>>>>>> = {
  plan: { categoria: CategoriaPlan, periodicidad: PeriodicidadPlan },
};

/** Las opciones de la lista fija de una columna, o `undefined` si la columna no tiene una. */
export function buscarListaFija(catalogo: string, columna: string): OpcionReferencia[] | undefined {
  const enumerado = LISTAS_FIJAS[catalogo]?.[columna];
  return enumerado && Object.entries(enumerado).map(([texto, valor]) => ({ valor, texto }));
}

export function armarOpcionesReferencia(referencia: ReferenciaCatalogo, filas: readonly FilaCatalogo[]): OpcionReferencia[] {
  const filtro = Object.entries(referencia.filtro);
  const opciones = new Map<string, OpcionReferencia>();
  for (const fila of filas.filter((candidata) => filtro.every(([columna, valor]) => String(candidata[columna]) === valor))) {
    const valor = String(fila[referencia.columnaValor]);
    opciones.set(valor, { valor, texto: `${valor} · ${String(fila[referencia.columnaTexto])}` });
  }
  return [...opciones.values()];
}

export const OPCIONES_BOOLEANO = [
  { valor: VALOR_SI, texto: TEXTO_SI },
  { valor: VALOR_NO, texto: TEXTO_NO },
] as const;
