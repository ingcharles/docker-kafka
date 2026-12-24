import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** El catálogo de tipos de movimiento del kárdex de la base de datos (valor = código, texto = su nombre). */
export interface CatalogoTiposMovimiento {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
