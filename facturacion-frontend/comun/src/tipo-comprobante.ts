// Tipos de comprobante electrónico del SRI: la lista y el nombre con que se muestran. Un solo lugar para que todos los combos y
// tablas de los micros escriban lo mismo; al servicio siempre viaja el código (FACTURA, NOTA_CREDITO...).
export const TIPOS_COMPROBANTE = ['FACTURA', 'LIQUIDACION_COMPRA', 'NOTA_CREDITO', 'NOTA_DEBITO', 'GUIA_REMISION', 'RETENCION'] as const;
export type TipoComprobante = (typeof TIPOS_COMPROBANTE)[number];

const NOMBRES_TIPO_COMPROBANTE: Readonly<Record<TipoComprobante, string>> = {
  FACTURA: 'Factura',
  LIQUIDACION_COMPRA: 'Liquidación de compra',
  NOTA_CREDITO: 'Nota de crédito',
  NOTA_DEBITO: 'Nota de débito',
  GUIA_REMISION: 'Guía de remisión',
  RETENCION: 'Comprobante de retención',
};

/** Nombre para mostrar de un tipo; un código que no se conoce se muestra tal cual. */
export function obtenerNombreTipoComprobante(tipo: string): string {
  return NOMBRES_TIPO_COMPROBANTE[tipo as TipoComprobante] ?? tipo;
}
