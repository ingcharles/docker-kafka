import type { Pagina } from '@facturacion-frontend/comun';
import type { FilaReporte } from '../../../aplicacion/tipos/fila-reporte';

/** La valoración del inventario trae su página dentro de `items`, junto al valor total. */
export interface RespuestaConLista {
  readonly items: Pagina<FilaReporte>;
  /** Valor del inventario completo; llega como texto. */
  readonly valorTotal: string | number;
}
