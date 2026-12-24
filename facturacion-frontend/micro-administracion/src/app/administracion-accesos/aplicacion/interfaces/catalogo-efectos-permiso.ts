import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** El catálogo de efectos de una excepción de permiso de la base de datos (valor = código, texto = su nombre). */
export interface CatalogoEfectosPermiso {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
