export interface EnvioSri {
  readonly estado: string;
  readonly mensajesRecepcion: string | null;
  readonly intentosAutorizacion: number;
  readonly ultimaConsultaEn: string | null;
  readonly numeroAutorizacion: string | null;
  readonly fechaAutorizacion: string | null;
  readonly motivoRechazo: string | null;
  readonly creadoEn: string;
}
