/** Opción de un catálogo del SRI (formas de pago, tipos de identificación). */
export interface OpcionCatalogo {
  readonly codigo: string;
  readonly descripcion: string;
  readonly predeterminado?: boolean;
}
