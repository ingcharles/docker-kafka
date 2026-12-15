import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Pide a la API los elementos de un catálogo de la base de datos. */
export type CargarCatalogo = () => Promise<readonly ElementoCatalogo[]>;
