import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';

/** Tarifas vigentes del catálogo del SRI (servicio de comprobantes). */
export interface CatalogoTarifas {
  listarVigentes(): Promise<readonly TarifaImpuesto[]>;
}
