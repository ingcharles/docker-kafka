import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los colores que puede tener la interfaz (catálogo de la base de datos). */
export interface CatalogoColoresInterfaz {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
