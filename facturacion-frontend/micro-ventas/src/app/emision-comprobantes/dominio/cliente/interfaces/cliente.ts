/** Cliente guardado de la empresa (comprobantes-service, /clientes). */
export interface Cliente {
  readonly id: string;
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly correo: string | null;
  readonly direccion: string | null;
}
