// Categoría de ítems y sus reglas. Dominio puro.
import type { TipoItem } from '../item/tipos/tipo-item';
import type { TipoCategoria } from './tipos/tipo-categoria';
import type { Categoria } from './interfaces/categoria';
import type { DatosCategoria } from './interfaces/datos-categoria';

export const TIPOS_CATEGORIA = ['PRODUCTO', 'SERVICIO', 'AMBOS'] as const;
export const ERROR_NOMBRE_CATEGORIA = 'Escribe el nombre de la categoría.';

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
