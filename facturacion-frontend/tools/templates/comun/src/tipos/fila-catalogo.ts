/** Fila de un catálogo tal como la devuelve `GET /catalogos/{catalogo}`: sus columnas llevan el nombre de la tabla. */
export type FilaCatalogo = Readonly<Record<string, unknown>>;
