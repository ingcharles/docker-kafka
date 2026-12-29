import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los anchos de papel del ticket (catálogo `ancho_ticket`). */
export interface CatalogoAnchosTicket {
  listar(): Promise<readonly ElementoCatalogo[]>;
}
