/** Lo que se escribe del documento sustento; sus impuestos y retenciones se editan por separado. */
export interface DatosDocumentoSustento {
  readonly clave: number;
  readonly codigoSustento: string;
  readonly tipoDocumento: string;
  readonly numero: string;
  readonly fecha: string;
  readonly totalSinImpuestos: number | null;
  readonly importeTotal: number | null;
}
