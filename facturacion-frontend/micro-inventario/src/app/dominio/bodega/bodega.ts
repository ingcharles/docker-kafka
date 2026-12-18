// Bodega: el lugar donde se guarda la existencia de los productos; cada empresa tiene una principal. Dominio puro.
import type { Bodega } from './interfaces/bodega';
import type { DatosBodega } from './interfaces/datos-bodega';

export const ERROR_CODIGO_BODEGA = 'Escribe el código de la bodega.';
export const ERROR_NOMBRE_BODEGA = 'Escribe el nombre de la bodega.';
export const ERROR_DESACTIVAR_PRINCIPAL = 'La bodega principal no se puede desactivar: primero elige otra como principal.';

export function validarBodega(datos: DatosBodega): string[] {
  const errores: string[] = [];
  if (datos.codigo.trim() === '') {
    errores.push(ERROR_CODIGO_BODEGA);
  }
  if (datos.nombre.trim() === '') {
    errores.push(ERROR_NOMBRE_BODEGA);
  }
  if (datos.esPrincipal && !datos.activa) {
    errores.push(ERROR_DESACTIVAR_PRINCIPAL);
  }
  return errores;
}

/** Sin bodega elegida: el servidor usa la principal de la empresa (o la crea con la primera compra). */
export const SIN_BODEGA = '';

/** El id de la bodega principal activa, para dejarla elegida por omisión; vacío si la empresa aún no tiene. */
export function obtenerIdBodegaPrincipal(bodegas: readonly Pick<Bodega, 'id' | 'esPrincipal' | 'activa'>[]): string {
  return bodegas.find((bodega) => bodega.esPrincipal && bodega.activa)?.id ?? SIN_BODEGA;
}

/** Cómo se nombra una bodega en listas y tablas: "001 · Bodega principal (principal)". */
export function describirBodega(bodega: Pick<Bodega, 'codigo' | 'nombre' | 'esPrincipal'>): string {
  return `${bodega.codigo} · ${bodega.nombre}${bodega.esPrincipal ? ' (principal)' : ''}`;
}
