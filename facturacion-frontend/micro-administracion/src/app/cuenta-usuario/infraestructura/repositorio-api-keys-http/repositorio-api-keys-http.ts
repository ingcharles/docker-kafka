import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioApiKeys } from '../../aplicacion/interfaces/repositorio-api-keys';
import type { ApiKey } from '../../dominio/cuenta/interfaces/api-key';
import type { ApiKeyCreada } from '../../dominio/cuenta/interfaces/api-key-creada';
import type { FiltroApiKeys } from '../../dominio/cuenta/interfaces/filtro-api-keys';
import type { NuevaApiKey } from '../../dominio/cuenta/interfaces/nueva-api-key';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/api-keys';

// Adaptador HTTP del puerto RepositorioApiKeys. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioApiKeysHttp implements RepositorioApiKeys {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltroApiKeys): Promise<Pagina<ApiKey>> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<ApiKey>>(apiIdentidadUrl + RUTA, { params }));
  }

  async crear(datos: NuevaApiKey): Promise<ApiKeyCreada> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.post<ApiKeyCreada>(apiIdentidadUrl + RUTA, datos));
  }

  async revocar(id: string): Promise<void> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.delete<void>(`${apiIdentidadUrl}${RUTA}/${encodeURIComponent(id)}`));
  }
}
