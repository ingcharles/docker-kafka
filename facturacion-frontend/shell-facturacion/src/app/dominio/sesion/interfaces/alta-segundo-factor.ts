export interface AltaSegundoFactor {
  /** Para escribirlo a mano si no se puede leer el QR. */
  readonly secreto: string;
  /** Imagen del código QR como URL de datos. */
  readonly codigoQr: string;
}
