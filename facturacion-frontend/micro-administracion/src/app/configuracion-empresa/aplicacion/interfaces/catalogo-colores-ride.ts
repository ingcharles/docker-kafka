import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los colores que puede tener el RIDE (catálogo de la base de datos): valor = tono #rrggbb, texto = nombre. */
export interface CatalogoColoresRide {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
