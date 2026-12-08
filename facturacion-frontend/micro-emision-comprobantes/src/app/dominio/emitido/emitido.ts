/** Lo que responde la API al emitir: el comprobante queda en BORRADOR y sigue solo (firma, envío al SRI, correo). */
export interface ComprobanteEmitido {
  readonly id: string;
  /** estab-ptoEmi-secuencial, p. ej. 001-001-000000123. */
  readonly numero: string;
  readonly estado: string;
  readonly importeTotal: number;
  /** true si la misma clave de idempotencia ya había emitido este comprobante: no se creó otro. */
  readonly repetida: boolean;
}

/** Opción de un catálogo del SRI (formas de pago, tipos de identificación). */
export interface OpcionCatalogo {
  readonly codigo: string;
  readonly descripcion: string;
}
