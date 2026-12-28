import type { OpcionCatalogo } from '../emitido/interfaces/opcion-catalogo';
import type { EmpresaEmisora } from './interfaces/empresa-emisora';
import type { PuntoVenta } from './interfaces/punto-venta';
// El emisor: la empresa activa (firma-electronica-service) y el punto de venta desde el que se emite.

export const PREFIJO_AGENTE_RETENCION = 'Agente de Retención Resolución No. ';

export const AMBIENTE_PRODUCCION = 'PRODUCCION';
export const ERROR_SIN_EMPRESA = 'No hay una empresa activa. Elige una en la barra superior.';
export const ERROR_SIN_PUNTO_VENTA = 'Elige el establecimiento y el punto de emisión.';

/** El de la empresa por defecto si existe; si no, el primero. */
export function elegirPorCodigo<T extends { readonly codigo: string }>(opciones: readonly T[], codigo: string): T | null {
  return opciones.find((opcion) => opcion.codigo === codigo) ?? opciones[0] ?? null;
}

/** Lo que el comprobante dirá del emisor además de sus datos (agente de retención y régimen RIMPE). */
export function armarLeyendasEmisor(empresa: EmpresaEmisora, leyendasRimpe: readonly OpcionCatalogo[]): string[] {
  const leyendas: string[] = [];
  if (empresa.agenteRetencion) {
    leyendas.push(PREFIJO_AGENTE_RETENCION + empresa.agenteRetencion);
  }
  const rimpe = leyendasRimpe.find((leyenda) => leyenda.codigo === empresa.regimenRimpe);
  if (rimpe) {
    leyendas.push(rimpe.descripcion);
  }
  return leyendas;
}

export function describirPuntoVenta(punto: PuntoVenta): string {
  return `${punto.establecimiento.codigo}-${punto.puntoEmision.codigo}`;
}
