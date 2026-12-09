// Catálogos que viven en la base de datos (tipos de comprobante, de identificación, roles...): las pantallas los piden a la API
// y no los escriben a mano. Aquí solo está la forma común de un elemento y cómo se arma desde las filas que devuelve la API.

/** Un elemento listo para un combo o una tabla: `valor` es lo que se envía al servicio y `texto` lo que se muestra. */
export interface ElementoCatalogo {
  readonly valor: string;
  readonly texto: string;
}

/** Fila de un catálogo tal como la devuelve `GET /catalogos/{catalogo}`: sus columnas llevan el nombre de la tabla. */
export type FilaCatalogo = Readonly<Record<string, unknown>>;

const COLUMNA_ACTIVO = 'activo';

/** Toma de cada fila activa la columna del valor y la del texto, en el orden en que llegan. */
export function convertirAElementosCatalogo(filas: readonly FilaCatalogo[], columnaValor: string, columnaTexto: string): readonly ElementoCatalogo[] {
  return filas
    .filter((fila) => fila[COLUMNA_ACTIVO] !== false)
    .map((fila) => ({ valor: String(fila[columnaValor]), texto: String(fila[columnaTexto]) }));
}

/** El texto que se muestra de un valor; si el catálogo no lo trae (desactivado o aún sin cargar) se muestra el valor tal cual. */
export function obtenerTextoCatalogo(elementos: readonly ElementoCatalogo[], valor: string): string {
  return elementos.find((elemento) => elemento.valor === valor)?.texto ?? valor;
}
