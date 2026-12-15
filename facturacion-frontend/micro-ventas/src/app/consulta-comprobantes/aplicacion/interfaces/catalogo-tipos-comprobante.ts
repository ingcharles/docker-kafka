import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los tipos de comprobante del catálogo de la base de datos (valor = clave que entiende el servicio, texto = su nombre). */
export interface CatalogoTiposComprobante {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
