/** Toda categoría nueva empieza activa: la API recibe el estado solo al actualizar. */
export interface DatosCategoria {
  readonly nombre: string;
  /** Id de la categoría padre; vacío si es de primer nivel. */
  readonly categoriaPadreId: string;
  readonly descripcion: string;
  readonly activa: boolean;
}
