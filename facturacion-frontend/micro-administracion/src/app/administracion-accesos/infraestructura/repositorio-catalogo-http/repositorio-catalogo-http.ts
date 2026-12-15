import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioCatalogo } from '../../aplicacion/interfaces/repositorio-catalogo';
import type { Permiso } from '../../dominio/accesos/interfaces/permiso';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioCatalogo. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioCatalogoHttp implements RepositorioCatalogo {
  private readonly http = inject(HttpClient);

  async listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>> {
    const params = Object.fromEntries(armarParametros(consulta));
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Pagina<Permiso>>(`${apiIdentidadUrl}/accesos/permisos`, { params }));
  }
}
