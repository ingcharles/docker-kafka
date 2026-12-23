import type { TipoItem } from './tipos/tipo-item';
import type { Item } from './interfaces/item';
import type { CambiosItem } from './interfaces/cambios-item';
import type { DatosItem } from './interfaces/datos-item';
// Ítem del inventario (producto o servicio) y sus reglas. Dominio puro: sin Angular ni acceso a la API.
/** Tipos de ítem que entiende la API: el producto lleva existencias; el servicio, no. */
export const TIPO_ITEM = { PRODUCTO: 'PRODUCTO', SERVICIO: 'SERVICIO' } as const;
export const TIPOS_ITEM = [TIPO_ITEM.PRODUCTO, TIPO_ITEM.SERVICIO] as const;
/** Formatos que exige la API (Tablas 17 y 18 del SRI). */
const CODIGO_IVA = /^\d{1,2}$/;
const CODIGO_CUATRO_DIGITOS = /^\d{4}$/;

export const ERROR_CODIGO_PRINCIPAL = 'Escribe el «Código principal» del ítem.';
export const ERROR_DESCRIPCION = 'Escribe la «Descripción» del ítem.';
export const ERROR_PRECIO = 'El «Precio unitario (USD, sin IVA)» debe ser mayor que cero.';
export const ERROR_IVA = 'Elige la «Tarifa de IVA» del ítem.';
export const ERROR_ICE = 'El código del campo «ICE» debe tener 4 dígitos (Tabla 18 del SRI).';
export const ERROR_IRBPNR = 'El código del campo «IRBPNR» debe tener 4 dígitos.';
export const ERROR_STOCK_MINIMO = 'El «Stock mínimo» no puede ser negativo.';
export const ERROR_CANTIDAD_INICIAL = 'La «Cantidad inicial» no puede ser negativa.';
export const ERROR_COSTO_INICIAL = 'Escribiste una «Cantidad inicial»: el «Costo unitario inicial» debe ser mayor que cero. Si no hay existencia inicial, deja vacía la «Cantidad inicial».';

export function esProducto(item: Pick<Item, 'tipo'>): boolean {
  return TIPO_ITEM.PRODUCTO === item.tipo;
}

/** Solo los productos llevan existencias: un servicio nunca tiene stock bajo. */
export function tieneStockBajo(item: Pick<Item, 'tipo' | 'cantidadDisponible' | 'stockMinimo'>): boolean {
  return esProducto(item) && item.stockMinimo > 0 && item.cantidadDisponible <= item.stockMinimo;
}

export function obtenerNombreTipoItem(tipo: TipoItem): string {
  return TIPO_ITEM.PRODUCTO === tipo ? 'Producto' : 'Servicio';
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
  if (TIPO_ITEM.PRODUCTO === datos.tipo && datos.cantidadInicial !== null) {
    if (datos.cantidadInicial < 0) {
      errores.push(ERROR_CANTIDAD_INICIAL);
    } else if (datos.cantidadInicial > 0 && (datos.costoInicial === null || datos.costoInicial <= 0)) {
      errores.push(ERROR_COSTO_INICIAL);
    }
  }
  return errores;
}
