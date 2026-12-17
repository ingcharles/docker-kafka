import type { Establecimiento } from './interfaces/establecimiento';
import type { PuntoEmision } from './interfaces/punto-emision';
// Establecimientos y puntos de emisión de la empresa, como opciones de los filtros de un reporte: el valor es el código
// de 3 dígitos que espera la API y el texto lo acompaña de la dirección o la descripción.

export const TEXTO_TODOS = 'Todos';

export function describirEstablecimiento(establecimiento: Establecimiento): string {
  return `${establecimiento.codigo} · ${establecimiento.direccion}`;
}

export function describirPuntoEmision(punto: PuntoEmision): string {
  return punto.descripcion ? `${punto.codigo} · ${punto.descripcion}` : punto.codigo;
}

export function buscarEstablecimiento(establecimientos: readonly Establecimiento[], codigo: string): Establecimiento | null {
  return establecimientos.find((establecimiento) => establecimiento.codigo === codigo) ?? null;
}
