import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEmpresas } from '../../aplicacion/interfaces/repositorio-empresas';
import type { EmpresaRegistrada } from '../../dominio/empresas/interfaces/empresa-registrada';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import { ServicioTokenPlataforma } from '../token-plataforma/servicio-token-plataforma';


// Adaptador HTTP del puerto RepositorioEmpresas: el alta, el listado y la edición usan el token de plataforma, no el de una empresa.
@Injectable()
export class RepositorioEmpresasHttp implements RepositorioEmpresas {
  private readonly http = inject(HttpClient);
  private readonly tokenPlataforma = inject(ServicioTokenPlataforma);

  async listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRegistrada>> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    return firstValueFrom(
      this.http.get<Pagina<EmpresaRegistrada>>(`${apiEmpresasUrl}/registradas`, {
        params: Object.fromEntries(armarParametros(consulta)),
        headers: await this.tokenPlataforma.obtenerCabeceras(),
      }),
    );
  }

  async actualizar({ id, ruc: _ruc, ...datos }: EmpresaRegistrada): Promise<void> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    await firstValueFrom(
      this.http.put<unknown>(`${apiEmpresasUrl}/registradas/${encodeURIComponent(id)}`, { ...datos, nombreComercial: datos.nombreComercial?.trim() || null }, {
        headers: await this.tokenPlataforma.obtenerCabeceras(),
      }),
    );
  }

  async crear(datos: NuevaEmpresa): Promise<void> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    const nombreComercial = datos.nombreComercial.trim();
    await firstValueFrom(
      this.http.post<unknown>(`${apiEmpresasUrl}`, { ...datos, nombreComercial: nombreComercial === '' ? null : nombreComercial }, {
        headers: await this.tokenPlataforma.obtenerCabeceras(),
      }),
    );
  }
}
