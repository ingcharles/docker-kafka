import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los ambientes del SRI del catálogo de la base de datos (valor = código que guarda la empresa, texto = su nombre). */
export interface CatalogoAmbientes {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
