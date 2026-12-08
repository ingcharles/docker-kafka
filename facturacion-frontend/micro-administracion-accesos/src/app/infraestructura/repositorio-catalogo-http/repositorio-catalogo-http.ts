import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioCatalogo } from '../../aplicacion/puertos';
import type { FiltroPermisosDeRol, Permiso, PermisoDeRol, Rol } from '../../dominio/accesos/accesos';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioCatalogo. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioCatalogoHttp implements RepositorioCatalogo {
  private readonly http = inject(HttpClient);

  async listarRoles(consulta: ConsultaPagina): Promise<Pagina<Rol>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<Rol>>(`${await this.base()}/roles`, { params }));
  }

  async listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<Permiso>>(`${await this.base()}/permisos`, { params }));
  }

  async listarPermisosDeRol(rol: string, consulta: ConsultaPagina, filtros: FiltroPermisosDeRol): Promise<Pagina<PermisoDeRol>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<PermisoDeRol>>(`${await this.rutaRol(rol)}/permisos`, { params }));
  }

  async asignarPermiso(rol: string, permiso: string): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(`${await this.rutaRol(rol)}/permisos/${encodeURIComponent(permiso)}`, {}));
  }

  async quitarPermiso(rol: string, permiso: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${await this.rutaRol(rol)}/permisos/${encodeURIComponent(permiso)}`));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/accesos`;
  }

  private async rutaRol(rol: string): Promise<string> {
    return `${await this.base()}/roles/${encodeURIComponent(rol)}`;
  }
}
