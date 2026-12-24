import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** El catálogo de tipos de establecimiento de la base de datos (valor = código, texto = su nombre). */
export interface CatalogoTiposEstablecimiento {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
