import type { ColumnaCatalogo } from '../../dominio/catalogos/interfaces/columna-catalogo';
import type { FilaCatalogo } from '../../dominio/catalogos/tipos/fila-catalogo';
import type { FiltroFilasCatalogo } from '../../dominio/catalogos/interfaces/filtro-filas-catalogo';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';

/**
 * Catálogos del SRI de comprobantes-service. Leerlos usa el token de la empresa activa; cambiarlos exige el token de super
 * administrador de la plataforma (la API responde 403 a cualquier otro).
 */
export interface RepositorioCatalogosSri {
  listarCatalogos(): Promise<readonly string[]>;
  listarColumnas(catalogo: string): Promise<readonly ColumnaCatalogo[]>;
  listarFilas(catalogo: string, consulta: ConsultaPagina, filtros: FiltroFilasCatalogo): Promise<Pagina<FilaCatalogo>>;
  registrar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void>;
  actualizar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void>;
  cambiarEstado(catalogo: string, claves: Readonly<Record<string, unknown>>, activo: boolean): Promise<void>;
}
