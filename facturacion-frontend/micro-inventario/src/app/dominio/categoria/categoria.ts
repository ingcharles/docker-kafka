// Categoría de ítems y sus reglas. Dominio puro.
import type { TipoItem } from '../item/item';

export const TIPOS_CATEGORIA = ['PRODUCTO', 'SERVICIO', 'AMBOS'] as const;
export type TipoCategoria = (typeof TIPOS_CATEGORIA)[number];

export const ERROR_NOMBRE_CATEGORIA = 'Escribe el nombre de la categoría.';

export interface Categoria {
  readonly id: string;
  readonly nombre: string;
  readonly tipo: TipoCategoria;
  readonly descripcion: string | null;
  readonly activa: boolean;
  readonly creadoEn: string;
}

/** Toda categoría nueva empieza activa: la API recibe el estado solo al actualizar. */
export interface DatosCategoria {
  readonly nombre: string;
  readonly tipo: TipoCategoria;
  readonly descripcion: string;
  readonly activa: boolean;
}

export interface FiltrosCategorias {
  readonly q?: string;
  readonly tipo?: TipoCategoria;
  readonly activa?: boolean;
}

const NOMBRES_TIPO: Record<TipoCategoria, string> = { PRODUCTO: 'Productos', SERVICIO: 'Servicios', AMBOS: 'Productos y servicios' };

export function obtenerNombreTipoCategoria(tipo: TipoCategoria): string {
  return NOMBRES_TIPO[tipo];
}

/** Una categoría solo se asigna a ítems de su tipo (AMBOS acepta cualquiera) y si está activa. */
export function admiteTipo(categoria: Pick<Categoria, 'tipo' | 'activa'>, tipo: TipoItem): boolean {
  return categoria.activa && (categoria.tipo === 'AMBOS' || categoria.tipo === tipo);
}

export function validarCategoria(datos: DatosCategoria): string[] {
  return datos.nombre.trim() === '' ? [ERROR_NOMBRE_CATEGORIA] : [];
}
