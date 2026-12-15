export interface Cliente {
  readonly id: string;
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly correo: string | null;
  readonly direccion: string | null;
  readonly telefono: string | null;
  readonly activo: boolean;
  readonly creadoEn: string;
}
