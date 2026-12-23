import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEmpresas } from '../../aplicacion/interfaces/repositorio-empresas';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import { ServicioTokenPlataforma } from '../token-plataforma/servicio-token-plataforma';

const RUTA = '/empresas';

// Adaptador HTTP del puerto RepositorioEmpresas: el alta usa el token de plataforma, no el de una empresa.
@Injectable()
export class RepositorioEmpresasHttp implements RepositorioEmpresas {
  private readonly http = inject(HttpClient);
  private readonly tokenPlataforma = inject(ServicioTokenPlataforma);

  async crear(datos: NuevaEmpresa): Promise<void> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    const nombreComercial = datos.nombreComercial.trim();
    await firstValueFrom(
      this.http.post<unknown>(`${apiEmpresasUrl}${RUTA}`, { ...datos, nombreComercial: nombreComercial === '' ? null : nombreComercial }, {
        headers: await this.tokenPlataforma.obtenerCabeceras(),
      }),
    );
  }
}
