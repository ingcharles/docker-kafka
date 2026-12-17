import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Unidades de medida activas del catálogo (servicio de comprobantes): el código que se guarda en el ítem y su nombre. */
export interface CatalogoUnidadesMedida {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
