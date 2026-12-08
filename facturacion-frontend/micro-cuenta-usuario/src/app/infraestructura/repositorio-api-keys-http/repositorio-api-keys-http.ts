import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioApiKeys } from '../../aplicacion/puertos';
import type { ApiKey, ApiKeyCreada, FiltroApiKeys, NuevaApiKey } from '../../dominio/cuenta/cuenta';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/api-keys';

// Adaptador HTTP del puerto RepositorioApiKeys. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioApiKeysHttp implements RepositorioApiKeys {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltroApiKeys): Promise<Pagina<ApiKey>> {
    const { apiUrl } = await obtenerConfiguracion();
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<ApiKey>>(apiUrl + RUTA, { params }));
  }

  async crear(datos: NuevaApiKey): Promise<ApiKeyCreada> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.post<ApiKeyCreada>(apiUrl + RUTA, datos));
  }

  async revocar(id: string): Promise<void> {
    const { apiUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.delete<void>(`${apiUrl}${RUTA}/${encodeURIComponent(id)}`));
  }
}
