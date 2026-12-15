import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los tipos de identificación del catálogo de la base de datos (valor = código del SRI, texto = su nombre). */
export interface CatalogoTiposIdentificacion {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
