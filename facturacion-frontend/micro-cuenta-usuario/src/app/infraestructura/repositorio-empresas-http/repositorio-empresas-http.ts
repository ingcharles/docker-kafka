import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEmpresas } from '../../aplicacion/puertos';
import type { EmpresaRol } from '../../dominio/cuenta/cuenta';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/usuarios/me/empresas';

// Adaptador HTTP del puerto RepositorioEmpresas. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioEmpresasHttp implements RepositorioEmpresas {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRol>> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Pagina<EmpresaRol>>(apiUrl + RUTA, { params: Object.fromEntries(armarParametros(consulta)) }));
  }

  async abandonar(ruc: string): Promise<void> {
    const { apiUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.delete<void>(`${apiUrl}${RUTA}/${encodeURIComponent(ruc)}`));
  }
}
