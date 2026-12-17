export interface Categoria {
  readonly id: string;
  readonly nombre: string;
  /** Categoría de la que cuelga; null si es de primer nivel. */
  readonly categoriaPadreId: string | null;
  readonly descripcion: string | null;
  readonly activa: boolean;
  readonly creadoEn: string;
}
