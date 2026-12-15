import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEmpresas } from '../../aplicacion/interfaces/repositorio-empresas';
import type { EmpresaRol } from '../../dominio/cuenta/interfaces/empresa-rol';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RUTA = '/usuarios/me/empresas';

// Adaptador HTTP del puerto RepositorioEmpresas. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioEmpresasHttp implements RepositorioEmpresas {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRol>> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Pagina<EmpresaRol>>(apiIdentidadUrl + RUTA, { params: Object.fromEntries(armarParametros(consulta)) }));
  }

  async abandonar(ruc: string): Promise<void> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.delete<void>(`${apiIdentidadUrl}${RUTA}/${encodeURIComponent(ruc)}`));
  }
}
