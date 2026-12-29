import type { ImpuestoLinea } from '../../calculo/interfaces/impuesto-linea';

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
  /** Nota de crédito: la mercadería de la línea vuelve al inventario cuando el SRI autorice. */
  readonly devuelveInventario?: boolean;
}
