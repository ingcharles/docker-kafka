// Ítem del inventario (producto o servicio) y sus reglas. Dominio puro: sin Angular ni acceso a la API.
export const TIPOS_ITEM = ['PRODUCTO', 'SERVICIO'] as const;
export type TipoItem = (typeof TIPOS_ITEM)[number];

/** Formatos que exige la API (Tablas 17 y 18 del SRI). */
const CODIGO_IVA = /^\d{1,2}$/;
const CODIGO_CUATRO_DIGITOS = /^\d{4}$/;

export const ERROR_CODIGO_PRINCIPAL = 'Escribe el código principal del ítem.';
export const ERROR_DESCRIPCION = 'Escribe la descripción del ítem.';
export const ERROR_PRECIO = 'El precio unitario debe ser mayor que cero.';
export const ERROR_IVA = 'Elige la tarifa de IVA del ítem.';
export const ERROR_ICE = 'El código de ICE es de 4 dígitos (Tabla 18).';
export const ERROR_IRBPNR = 'El código de IRBPNR es de 4 dígitos.';
export const ERROR_STOCK_MINIMO = 'El stock mínimo no puede ser negativo.';
export const ERROR_CANTIDAD_INICIAL = 'La cantidad inicial no puede ser negativa.';
export const ERROR_COSTO_INICIAL = 'Con cantidad inicial, indica su costo unitario (cero o más).';

export interface Item {
  readonly id: string;
  readonly ruc: string;
  readonly tipo: TipoItem;
  readonly categoriaId: string | null;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string | null;
  readonly descripcion: string;
  readonly precioUnitario: number;
  readonly unidadMedida: string | null;
  readonly cantidadDisponible: number;
  readonly cantidadReservada: number;
  readonly stockMinimo: number;
  readonly activo: boolean;
  readonly codigoPorcentajeIva: string;
  readonly codigoIce: string | null;
  readonly codigoIrbpnr: string | null;
}

/** Lo que se puede cambiar de un ítem: el tipo y los códigos no cambian una vez creado. */
export interface CambiosItem {
  readonly categoriaId: string | null;
  readonly descripcion: string;
  readonly precioUnitario: number | null;
  readonly unidadMedida: string;
  readonly stockMinimo: number | null;
  readonly activo: boolean;
  readonly codigoPorcentajeIva: string;
  readonly codigoIce: string;
  readonly codigoIrbpnr: string;
}

/** Ítem nuevo: además de lo editable, el tipo, los códigos y el stock con el que empieza. Todo ítem nuevo empieza activo:
 * la API no recibe el estado al crear, solo al actualizar. */
export interface DatosItem extends CambiosItem {
  readonly tipo: TipoItem;
  readonly codigoPrincipal: string;
  readonly codigoAuxiliar: string;
  readonly cantidadInicial: number | null;
  readonly costoInicial: number | null;
}

/** Filtros del listado; vacíos = sin filtro. */
export interface FiltrosItems {
  readonly q?: string;
  readonly tipo?: TipoItem;
  readonly categoriaId?: string;
  readonly activo?: boolean;
  readonly stockBajo?: boolean;
}

export function esProducto(item: Pick<Item, 'tipo'>): boolean {
  return item.tipo === 'PRODUCTO';
}

/** Solo los productos llevan existencias: un servicio nunca tiene stock bajo. */
export function tieneStockBajo(item: Pick<Item, 'tipo' | 'cantidadDisponible' | 'stockMinimo'>): boolean {
  return esProducto(item) && item.stockMinimo > 0 && item.cantidadDisponible <= item.stockMinimo;
}

export function obtenerNombreTipoItem(tipo: TipoItem): string {
  return tipo === 'PRODUCTO' ? 'Producto' : 'Servicio';
}

export function validarCambiosItem(datos: CambiosItem): string[] {
  const errores: string[] = [];
  if (datos.descripcion.trim() === '') {
    errores.push(ERROR_DESCRIPCION);
  }
  if (datos.precioUnitario === null || !(datos.precioUnitario > 0)) {
    errores.push(ERROR_PRECIO);
  }
  if (!CODIGO_IVA.test(datos.codigoPorcentajeIva)) {
    errores.push(ERROR_IVA);
  }
  if (datos.codigoIce.trim() !== '' && !CODIGO_CUATRO_DIGITOS.test(datos.codigoIce.trim())) {
    errores.push(ERROR_ICE);
  }
  if (datos.codigoIrbpnr.trim() !== '' && !CODIGO_CUATRO_DIGITOS.test(datos.codigoIrbpnr.trim())) {
    errores.push(ERROR_IRBPNR);
  }
  if (datos.stockMinimo !== null && datos.stockMinimo < 0) {
    errores.push(ERROR_STOCK_MINIMO);
  }
  return errores;
}

export function validarItem(datos: DatosItem): string[] {
  const errores: string[] = [];
  if (datos.codigoPrincipal.trim() === '') {
    errores.push(ERROR_CODIGO_PRINCIPAL);
  }
  errores.push(...validarCambiosItem(datos));
  if (datos.tipo === 'PRODUCTO' && datos.cantidadInicial !== null) {
    if (datos.cantidadInicial < 0) {
      errores.push(ERROR_CANTIDAD_INICIAL);
    } else if (datos.cantidadInicial > 0 && (datos.costoInicial === null || datos.costoInicial < 0)) {
      errores.push(ERROR_COSTO_INICIAL);
    }
  }
  return errores;
}
