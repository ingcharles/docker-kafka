export interface SesionSegundoFactor {
  readonly token: string;
  /** Solo al configurar el segundo factor: se muestran una vez. */
  readonly codigosRecuperacion?: readonly string[];
}
