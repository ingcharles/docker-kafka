import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioRoles } from '../../aplicacion/interfaces/repositorio-roles';
import type { RolAsignable } from '../../dominio/cuenta/interfaces/rol-asignable';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/accesos/roles';

// Adaptador HTTP del puerto RepositorioRoles. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioRolesHttp implements RepositorioRoles {
  private readonly http = inject(HttpClient);

  async listarAsignables(consulta: ConsultaPagina): Promise<Pagina<RolAsignable>> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    const params = Object.fromEntries(armarParametros(consulta, { asignable: true }));
    return firstValueFrom(this.http.get<Pagina<RolAsignable>>(apiIdentidadUrl + RUTA, { params }));
  }
}
