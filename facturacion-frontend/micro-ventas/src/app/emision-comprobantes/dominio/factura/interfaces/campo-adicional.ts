/** Información adicional del comprobante (campoAdicional del XML y del RIDE). */
export interface CampoAdicional {
  /** Identifica el dato en la pantalla. */
  readonly clave: number;
  readonly nombre: string;
  readonly valor: string;
}
