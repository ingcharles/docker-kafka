/** Lo que se usa de cada fila de `GET /comprobantes`. */
export interface ComprobanteListado {
  readonly id: string;
  readonly estado: string;
  readonly establecimiento: string;
  readonly puntoEmision: string;
  readonly secuencial: string;
  readonly fechaEmision: string;
  readonly numeroAutorizacion: string | null;
  readonly compradorTipoIdentificacion: string;
  readonly compradorIdentificacion: string;
  readonly compradorRazonSocial: string;
  readonly compradorDireccion: string | null;
  readonly compradorCorreo: string | null;
  readonly importeTotal: number;
}
