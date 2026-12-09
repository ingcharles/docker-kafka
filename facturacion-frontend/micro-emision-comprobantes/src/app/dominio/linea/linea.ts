import { IMPUESTO_ICE, IMPUESTO_IRBPNR, IMPUESTO_IVA, type ImpuestoLinea, type LineaCalculable } from '../calculo/calculo';
import { resolverImpuesto, type TarifaImpuesto } from '../tarifa/tarifa';

/** Ítem activo de inventario que se puede vender: la línea copia sus datos y su clasificación tributaria. */
export interface ItemVendible {
  readonly id: string;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string | null;
  readonly descripcion: string;
  readonly precioUnitario: number;
  readonly codigoPorcentajeIva: string;
  readonly codigoIce: string | null;
  readonly codigoIrbpnr: string | null;
}

/** Línea de un comprobante. clave identifica la línea en la pantalla; itemId enlaza con inventario (descarga stock). */
export interface LineaComprobante {
  readonly clave: number;
  readonly itemId: string | null;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string;
  readonly descripcion: string;
  readonly cantidad: number | null;
  readonly precioUnitario: number | null;
  readonly descuento: number | null;
  /** IVA elegido (Tabla 17); los demás impuestos salen del ítem. */
  readonly codigoPorcentajeIva: string;
  readonly impuestos: readonly ImpuestoLinea[];
}

/** Lo que el usuario edita en una línea. */
export interface CambiosLinea {
  readonly codigoPrincipal: string;
  readonly descripcion: string;
  readonly cantidad: number | null;
  readonly precioUnitario: number | null;
  readonly descuento: number | null;
  readonly codigoPorcentajeIva: string;
}

const CANTIDAD_INICIAL = 1;

function resolverImpuestos(tarifas: readonly TarifaImpuesto[], iva: string, ice: string | null, irbpnr: string | null): ImpuestoLinea[] {
  return [
    resolverImpuesto(tarifas, IMPUESTO_IVA, iva),
    ice ? resolverImpuesto(tarifas, IMPUESTO_ICE, ice) : null,
    irbpnr ? resolverImpuesto(tarifas, IMPUESTO_IRBPNR, irbpnr) : null,
  ].filter((impuesto): impuesto is ImpuestoLinea => impuesto !== null);
}

export function crearLineaDesdeItem(clave: number, item: ItemVendible, tarifas: readonly TarifaImpuesto[]): LineaComprobante {
  return {
    clave,
    itemId: item.id,
    codigoPrincipal: item.codigoPrincipal,
    codigoAuxiliar: item.codigoAuxiliar ?? '',
    descripcion: item.descripcion,
    cantidad: CANTIDAD_INICIAL,
    precioUnitario: item.precioUnitario,
    descuento: null,
    codigoPorcentajeIva: item.codigoPorcentajeIva,
    impuestos: resolverImpuestos(tarifas, item.codigoPorcentajeIva, item.codigoIce, item.codigoIrbpnr),
  };
}

/** Línea escrita a mano (sin ítem de inventario): solo lleva IVA. */
export function crearLineaManual(clave: number, codigoPorcentajeIva: string, tarifas: readonly TarifaImpuesto[]): LineaComprobante {
  return {
    clave, itemId: null, codigoPrincipal: '', codigoAuxiliar: '', descripcion: '', cantidad: CANTIDAD_INICIAL, precioUnitario: null,
    descuento: null, codigoPorcentajeIva, impuestos: resolverImpuestos(tarifas, codigoPorcentajeIva, null, null),
  };
}

/** Aplica lo editado; si cambió el IVA, lo vuelve a buscar en el catálogo y conserva ICE e IRBPNR. */
export function cambiarLinea(linea: LineaComprobante, cambios: CambiosLinea, tarifas: readonly TarifaImpuesto[]): LineaComprobante {
  const impuestos =
    cambios.codigoPorcentajeIva === linea.codigoPorcentajeIva
      ? linea.impuestos
      : [
          ...resolverImpuestos(tarifas, cambios.codigoPorcentajeIva, null, null),
          ...linea.impuestos.filter((impuesto) => impuesto.codigo !== IMPUESTO_IVA),
        ];
  return { ...linea, ...cambios, impuestos };
}

export function tieneIva(linea: LineaComprobante): boolean {
  return linea.impuestos.some((impuesto) => impuesto.codigo === IMPUESTO_IVA);
}

/** Para calcular: un campo vacío cuenta como cero (la validación ya avisa que falta). */
export function aCalculable(linea: LineaComprobante): LineaCalculable {
  return {
    cantidad: linea.cantidad ?? 0,
    precioUnitario: linea.precioUnitario ?? 0,
    descuento: linea.descuento ?? 0,
    impuestos: linea.impuestos,
  };
}
