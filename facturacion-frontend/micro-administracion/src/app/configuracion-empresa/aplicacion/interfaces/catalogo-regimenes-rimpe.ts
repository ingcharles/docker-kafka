import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los regímenes RIMPE del catálogo de la base de datos (valor = código que guarda la empresa, texto = su nombre). */
export interface CatalogoRegimenesRimpe {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
