import type { DetalleGuia } from './detalle-guia';

/** Quien recibe los bienes, con el motivo del traslado, el comprobante que lo sustenta (opcional) y lo que se le lleva. */
export interface DestinatarioGuia {
  /** Identifica al destinatario en la pantalla. */
  readonly clave: number;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly direccion: string;
  readonly motivoTraslado: string;
  /** Uno o varios correos separados por coma; vacío = no se le notifica la guía. */
  readonly correo: string;
  readonly ruta: string;
  /** Código del establecimiento de destino (3 dígitos), opcional. */
  readonly codigoEstablecimientoDestino: string;
  readonly documentoAduanero: string;
  /** Tipo del comprobante que sustenta el traslado (Tabla 4), opcional. */
  readonly tipoDocumentoSustento: string;
  /** `001-001-000000123`. */
  readonly numeroDocumentoSustento: string;
  readonly autorizacionDocumentoSustento: string;
  /** `aaaa-mm-dd`. */
  readonly fechaDocumentoSustento: string;
  readonly detalles: readonly DetalleGuia[];
}
