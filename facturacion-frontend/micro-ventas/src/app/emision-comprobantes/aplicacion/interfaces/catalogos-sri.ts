import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import type { CodigoRetencion } from '../../dominio/retencion/interfaces/codigo-retencion';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';

/** Catálogos del SRI vigentes hoy (comprobantes-service). */
export interface CatalogosSri {
  listarTarifas(): Promise<readonly TarifaImpuesto[]>;
  listarFormasPago(): Promise<readonly OpcionCatalogo[]>;
  listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]>;
  /** Impuestos que se retienen (renta, IVA, ISD). */
  listarImpuestosRetencion(): Promise<readonly OpcionCatalogo[]>;
  /** Códigos de retención vigentes con su porcentaje; la renta puede no tener ninguno cargado. */
  listarCodigosRetencion(): Promise<readonly CodigoRetencion[]>;
  /** Sustentos tributarios del ATS. */
  listarSustentos(): Promise<readonly OpcionCatalogo[]>;
  /** Leyenda de cada régimen RIMPE (código = régimen, descripción = leyenda). */
  listarLeyendasRimpe(): Promise<readonly OpcionCatalogo[]>;
  /** Tipos de comprobante. */
  listarTiposComprobante(): Promise<readonly OpcionCatalogo[]>;
}
