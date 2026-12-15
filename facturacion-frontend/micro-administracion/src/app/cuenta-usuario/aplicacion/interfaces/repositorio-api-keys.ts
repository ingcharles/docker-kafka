import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { ApiKey } from '../../dominio/cuenta/interfaces/api-key';
import type { ApiKeyCreada } from '../../dominio/cuenta/interfaces/api-key-creada';
import type { FiltroApiKeys } from '../../dominio/cuenta/interfaces/filtro-api-keys';
import type { NuevaApiKey } from '../../dominio/cuenta/interfaces/nueva-api-key';

export interface RepositorioApiKeys {
  listar(consulta: ConsultaPagina, filtros: FiltroApiKeys): Promise<Pagina<ApiKey>>;
  crear(datos: NuevaApiKey): Promise<ApiKeyCreada>;
  revocar(id: string): Promise<void>;
}
