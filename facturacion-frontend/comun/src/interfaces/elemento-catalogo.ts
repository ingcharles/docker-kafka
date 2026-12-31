/** Un elemento listo para un combo o una tabla: `valor` es lo que se envía al servicio y `texto` lo que se muestra. */
export interface ElementoCatalogo {
  readonly valor: string;
  readonly texto: string;
  /** La fila que el catálogo marca para que un formulario nuevo la traiga elegida. */
  readonly predeterminado?: boolean;
}
