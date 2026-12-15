import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { DetalleComprobante } from '../../dominio/comprobante/interfaces/detalle-comprobante';
import type { FiltrosComprobantes } from '../../dominio/comprobante/interfaces/filtros-comprobantes';
import type { ResumenComprobante } from '../../dominio/comprobante/interfaces/resumen-comprobante';

/** Comprobantes de la empresa activa (comprobantes-service). obtener devuelve null si no existe. */
export interface LecturaComprobantes {
  listar(consulta: ConsultaPagina, filtros: FiltrosComprobantes): Promise<Pagina<ResumenComprobante>>;
  obtener(id: string): Promise<DetalleComprobante | null>;
}
