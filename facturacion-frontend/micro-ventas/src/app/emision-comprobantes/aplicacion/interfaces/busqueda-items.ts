import type { ItemVendible } from '../../dominio/linea/interfaces/item-vendible';

/** Ítems activos de inventario que coinciden con un texto (código o descripción). */
export interface BusquedaItems {
  buscar(texto: string): Promise<readonly ItemVendible[]>;
}
