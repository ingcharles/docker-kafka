import { IMPUESTO_IVA, type ImpuestoLinea, type TipoTarifa } from '../calculo/calculo';

/** Fila vigente del catálogo de tarifas (Tablas 17, 18 y 19 del SRI) de comprobantes-service. */
export interface TarifaImpuesto {
  readonly impuestoCodigo: string;
  readonly codigoPorcentaje: string;
  readonly descripcion: string;
  readonly tarifa: number;
  readonly tipoTarifa: TipoTarifa;
}

const TARIFA_PREFERIDA: TipoTarifa = 'PORCENTAJE';

/**
 * Impuesto de una línea a partir del catálogo. Si el código tiene las dos modalidades (p. ej. ICE 3031: 75 % y USD 10),
 * se usa la porcentual, igual que el servidor cuando no se indica tipoTarifa. null si no está vigente.
 */
export function resolverImpuesto(tarifas: readonly TarifaImpuesto[], codigo: string, codigoPorcentaje: string): ImpuestoLinea | null {
  const candidatas = tarifas.filter((tarifa) => tarifa.impuestoCodigo === codigo && tarifa.codigoPorcentaje === codigoPorcentaje);
  const elegida = candidatas.find((tarifa) => tarifa.tipoTarifa === TARIFA_PREFERIDA) ?? candidatas[0];
  return elegida
    ? { codigo, codigoPorcentaje, tipoTarifa: elegida.tipoTarifa, tarifa: elegida.tarifa }
    : null;
}

export function filtrarTarifasIva(tarifas: readonly TarifaImpuesto[]): readonly TarifaImpuesto[] {
  return tarifas.filter((tarifa) => tarifa.impuestoCodigo === IMPUESTO_IVA);
}
