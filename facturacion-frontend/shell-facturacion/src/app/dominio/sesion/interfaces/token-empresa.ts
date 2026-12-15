/** Token para operar una empresa (lo emite la API, vale poco tiempo y no se guarda: vive en memoria del shell). */
export interface TokenEmpresa {
  ruc: string;
  token: string;
  /** Instante de vencimiento en milisegundos desde 1970. */
  venceEn: number;
}
