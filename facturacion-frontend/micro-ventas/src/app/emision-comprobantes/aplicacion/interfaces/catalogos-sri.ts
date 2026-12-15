import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';

/** Catálogos del SRI vigentes hoy (comprobantes-service). */
export interface CatalogosSri {
  listarTarifas(): Promise<readonly TarifaImpuesto[]>;
  listarFormasPago(): Promise<readonly OpcionCatalogo[]>;
  listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]>;
}
