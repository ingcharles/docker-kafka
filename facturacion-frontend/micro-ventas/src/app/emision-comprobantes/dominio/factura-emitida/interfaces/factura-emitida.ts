/** Una factura ya autorizada, para copiar sus datos en una nota o en una guía. */
export interface FacturaEmitida {
  readonly id: string;
  /** `001-001-000000123`. */
  readonly numero: string;
  /** `aaaa-mm-dd`, en hora de Ecuador. */
  readonly fecha: string;
  readonly autorizacion: string;
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly direccion: string;
  readonly correo: string;
  readonly importeTotal: number;
}
