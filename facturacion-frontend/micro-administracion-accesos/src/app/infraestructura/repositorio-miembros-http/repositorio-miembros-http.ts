import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioMiembros } from '../../aplicacion/puertos';
import type { FiltroMiembros, Miembro, NuevoMiembro } from '../../dominio/accesos/accesos';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioMiembros. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioMiembrosHttp implements RepositorioMiembros {
  private readonly http = inject(HttpClient);

  async listar(ruc: string, consulta: ConsultaPagina, filtros: FiltroMiembros): Promise<Pagina<Miembro>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Miembro>>(await this.ruta(ruc), { params }));
  }

  async agregar(ruc: string, datos: NuevoMiembro): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.ruta(ruc), datos));
  }

  async cambiarRol(ruc: string, usuarioId: string, rol: string): Promise<void> {
    await firstValueFrom(this.http.patch<unknown>(`${await this.ruta(ruc)}/${encodeURIComponent(usuarioId)}`, { rol }));
  }

  async revocar(ruc: string, usuarioId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${await this.ruta(ruc)}/${encodeURIComponent(usuarioId)}`));
  }

  private async ruta(ruc: string): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/empresas/${encodeURIComponent(ruc)}/usuarios`;
  }
}
