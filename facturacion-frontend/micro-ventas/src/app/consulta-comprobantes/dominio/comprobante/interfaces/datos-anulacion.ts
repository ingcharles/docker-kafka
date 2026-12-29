/** Anulación: se registra después de anularlo en el portal del SRI. */
export interface DatosAnulacion {
  readonly motivo: string;
  /** aaaa-mm-dd; vacío = hoy. */
  readonly fechaAnulacion: string;
  readonly aceptadaPorReceptor: boolean;
}
