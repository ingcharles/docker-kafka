export interface Notificacion {
  readonly destinatario: string;
  readonly estado: string;
  readonly motivoError: string | null;
  readonly enviadoEn: string | null;
}
