/** Un bien que se traslada al destinatario: sin precio ni impuestos, una guía no es una venta. */
export interface DetalleGuia {
  /** Identifica el detalle dentro de su destinatario en la pantalla. */
  readonly clave: number;
  readonly codigoPrincipal: string;
  readonly descripcion: string;
  readonly cantidad: number | null;
}
