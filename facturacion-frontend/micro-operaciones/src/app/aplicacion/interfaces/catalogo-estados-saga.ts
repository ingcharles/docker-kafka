import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los estados de una saga del catálogo de la base de datos (valor = código del orquestador, texto = su nombre). */
export interface CatalogoEstadosSaga {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
