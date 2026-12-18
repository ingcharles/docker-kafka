import type { ImpuestoDocumento } from './impuesto-documento';
import type { LineaRetencion } from './linea-retencion';

/** El comprobante de compra sobre el que se retiene, con sus impuestos y las retenciones que se le aplican. */
export interface DocumentoSustento {
  /** Identifica el documento en la pantalla. */
  readonly clave: number;
  /** Sustento tributario del ATS (Tabla 5). */
  readonly codigoSustento: string;
  /** Tipo del comprobante recibido (Tabla 4). */
  readonly tipoDocumento: string;
  /** `001-001-000000123`. */
  readonly numero: string;
  /** `aaaa-mm-dd`. */
  readonly fecha: string;
  readonly totalSinImpuestos: number | null;
  readonly importeTotal: number | null;
  readonly impuestos: readonly ImpuestoDocumento[];
  readonly retenciones: readonly LineaRetencion[];
}
