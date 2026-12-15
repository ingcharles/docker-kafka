export interface Comprador {
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly direccion: string;
  /** Uno o varios correos separados por coma; vacío = no se envía el comprobante por correo. */
  readonly correo: string;
}
