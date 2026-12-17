/** El comprobante que corrige una nota de crédito, como lo escribe la persona (la fecha en `aaaa-mm-dd`, la del campo de fecha). */
export interface DocumentoModificado {
  /** `001-001-000000123`. */
  readonly numero: string;
  readonly fecha: string;
  readonly motivo: string;
}
