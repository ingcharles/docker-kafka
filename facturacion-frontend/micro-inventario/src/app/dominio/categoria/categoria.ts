// Categoría de ítems y sus reglas. Dominio puro. La categoría solo clasifica los ítems y se organiza como árbol
// (Bebidas › Gaseosas); no restringe qué ítems admite: eso lo decide el tipo del ítem.
import type { Categoria } from './interfaces/categoria';
import type { DatosCategoria } from './interfaces/datos-categoria';

export const ERROR_NOMBRE_CATEGORIA = 'Escribe el nombre de la categoría.';
export const SEPARADOR_RUTA = ' › ';

export function validarCategoria(datos: DatosCategoria): string[] {
  return datos.nombre.trim() === '' ? [ERROR_NOMBRE_CATEGORIA] : [];
}

/** Nombre con sus ancestros ("Bebidas › Gaseosas"); un padre que no está en la lista se omite y un ciclo corta la subida. */
export function describirRutaCategoria(categoria: Categoria, porId: ReadonlyMap<string, Categoria>): string {
  const nombres = [categoria.nombre];
  const visitados = new Set<string>([categoria.id]);
  let padreId = categoria.categoriaPadreId;
  while (padreId !== null && !visitados.has(padreId)) {
    visitados.add(padreId);
    const padre = porId.get(padreId);
    if (!padre) {
      break;
    }
    nombres.unshift(padre.nombre);
    padreId = padre.categoriaPadreId;
  }
  return nombres.join(SEPARADOR_RUTA);
}

/** Las que pueden ser padre de {@code categoriaId}: activas, y nunca ella misma ni una de sus descendientes (formarían un ciclo). */
export function listarPadresPosibles(categorias: readonly Categoria[], categoriaId: string | null): Categoria[] {
  const excluidas = new Set<string>(categoriaId === null ? [] : [categoriaId]);
  let creciendo = categoriaId !== null;
  while (creciendo) {
    creciendo = false;
    for (const categoria of categorias) {
      if (categoria.categoriaPadreId !== null && excluidas.has(categoria.categoriaPadreId) && !excluidas.has(categoria.id)) {
        excluidas.add(categoria.id);
        creciendo = true;
      }
    }
  }
  return categorias.filter((categoria) => categoria.activa && !excluidas.has(categoria.id));
}
