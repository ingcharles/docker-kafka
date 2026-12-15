import type { EstadoComprobante } from '../tipos/estado-comprobante';

export interface ResumenComprobante {
  readonly id: string;
  readonly tipoComprobante: string;
  readonly ambiente: string;
  readonly establecimiento: string;
  readonly puntoEmision: string;
  readonly secuencial: string;
  readonly claveAcceso: string;
  readonly fechaEmision: string;
  readonly compradorTipoIdentificacion: string;
  readonly compradorIdentificacion: string;
  readonly compradorRazonSocial: string;
  readonly compradorCorreo: string | null;
  readonly importeTotal: number;
  readonly estado: EstadoComprobante;
  readonly numeroAutorizacion: string | null;
  readonly fechaAutorizacion: string | null;
  readonly motivoRechazo: string | null;
  readonly anuladoEn: string | null;
  readonly motivoAnulacion: string | null;
}
