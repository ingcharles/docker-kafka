// Tarifas de impuestos del catálogo del SRI (tarifa_impuesto en comprobantes-service). Cambian con la normativa: se
// leen de la API, nunca se escriben en el código. Solo los códigos de impuesto son fijos (Tabla 16).
export const IMPUESTO_IVA = '2';
export const IMPUESTO_ICE = '3';
export const IMPUESTO_IRBPNR = '5';

export interface TarifaImpuesto {
  readonly impuestoCodigo: string;
  readonly codigoPorcentaje: string;
  readonly descripcion: string;
  readonly tarifa: number;
}

export function filtrarPorImpuesto(tarifas: readonly TarifaImpuesto[], impuesto: string): TarifaImpuesto[] {
  return tarifas.filter((tarifa) => tarifa.impuestoCodigo === impuesto);
}

/** Texto para elegir la tarifa: la descripción del SRI con su código. */
export function describirTarifa(tarifa: TarifaImpuesto): string {
  return `${tarifa.descripcion} (${tarifa.codigoPorcentaje})`;
}

/** Descripción de un código de IVA, o el código solo si el catálogo no lo tiene (por ejemplo, una tarifa ya no vigente). */
export function describirCodigoIva(tarifas: readonly TarifaImpuesto[], codigo: string): string {
  const tarifa = tarifas.find((t) => t.impuestoCodigo === IMPUESTO_IVA && t.codigoPorcentaje === codigo);
  return tarifa ? tarifa.descripcion : codigo;
}
