/** Quién transporta, desde dónde y cuándo. La fecha de inicio es la de la emisión de la guía. */
export interface TransporteGuia {
  readonly razonSocial: string;
  /** Tipo de identificación del transportista (catálogo del SRI). */
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly placa: string;
  readonly direccionPartida: string;
  /** `aaaa-mm-dd`. */
  readonly fechaInicio: string;
  /** `aaaa-mm-dd`. */
  readonly fechaFin: string;
}
