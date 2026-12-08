import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioExcepciones } from '../../aplicacion/puertos';
import type { EfectoPermiso, Excepcion } from '../../dominio/accesos/accesos';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioExcepciones. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioExcepcionesHttp implements RepositorioExcepciones {
  private readonly http = inject(HttpClient);

  async listar(ruc: string, usuarioId: string, consulta: ConsultaPagina): Promise<Pagina<Excepcion>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<Excepcion>>(await this.ruta(ruc, usuarioId), { params }));
  }

  async guardar(ruc: string, usuarioId: string, permiso: string, efecto: EfectoPermiso): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(`${await this.ruta(ruc, usuarioId)}/${encodeURIComponent(permiso)}`, { efecto }));
  }

  async quitar(ruc: string, usuarioId: string, permiso: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${await this.ruta(ruc, usuarioId)}/${encodeURIComponent(permiso)}`));
  }

  private async ruta(ruc: string, usuarioId: string): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/empresas/${encodeURIComponent(ruc)}/usuarios/${encodeURIComponent(usuarioId)}/permisos`;
  }
}
