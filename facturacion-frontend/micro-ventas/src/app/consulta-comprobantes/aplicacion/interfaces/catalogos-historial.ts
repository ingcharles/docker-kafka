import type { ElementoCatalogo } from '@facturacion-frontend/comun';

/** Los catálogos de la base de datos con los que se nombra el historial de un comprobante. */
export interface CatalogosHistorial {
  listarPasos(): Promise<readonly ElementoCatalogo[]>;
  listarEstadosPaso(): Promise<readonly ElementoCatalogo[]>;
  listarEstadosEnvio(): Promise<readonly ElementoCatalogo[]>;
  listarEstadosCorreo(): Promise<readonly ElementoCatalogo[]>;
}
