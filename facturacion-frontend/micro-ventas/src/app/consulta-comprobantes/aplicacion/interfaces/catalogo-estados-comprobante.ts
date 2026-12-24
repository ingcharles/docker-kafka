import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** El catálogo de estados de un comprobante de la base de datos (valor = código, texto = su nombre). */
export interface CatalogoEstadosComprobante {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
