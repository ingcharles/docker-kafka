import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { LIMITE_MAXIMO, armarParametros, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioSedes } from '../../aplicacion/interfaces/repositorio-sedes';
import type { EstablecimientoEmpresa } from '../../dominio/accesos/interfaces/establecimiento-empresa';
import type { PuntoEmisionEmpresa } from '../../dominio/accesos/interfaces/punto-emision-empresa';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { EmpresaActiva } from './interfaces/empresa-activa';

const ORDEN_CODIGO = 'codigo,asc';
const PRIMERA_PAGINA = 0;
const SOLO_UNA = 1;

// Adaptador HTTP del puerto RepositorioSedes. El token es el de la empresa activa, así que la lista de empresas trae solo esa.
@Injectable()
export class RepositorioSedesHttp implements RepositorioSedes {
  private readonly http = inject(HttpClient);

  async listarEstablecimientos(): Promise<readonly EstablecimientoEmpresa[]> {
    const pagina = await firstValueFrom(
      this.http.get<Pagina<EstablecimientoEmpresa>>(await this.rutaEstablecimientos(), { params: this.parametrosCodigo() }),
    );
    return pagina.items;
  }

  async listarPuntos(establecimientoId: string): Promise<readonly PuntoEmisionEmpresa[]> {
    const ruta = `${await this.rutaEstablecimientos()}/${encodeURIComponent(establecimientoId)}/puntos-emision`;
    const pagina = await firstValueFrom(this.http.get<Pagina<PuntoEmisionEmpresa>>(ruta, { params: this.parametrosCodigo() }));
    return pagina.items;
  }

  private parametrosCodigo(): Record<string, string> {
    return Object.fromEntries(armarParametros({ page: PRIMERA_PAGINA, limit: LIMITE_MAXIMO, sort: ORDEN_CODIGO }));
  }

  private async rutaEstablecimientos(): Promise<string> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    const empresas = await firstValueFrom(
      this.http.get<Pagina<EmpresaActiva>>(apiEmpresasUrl, { params: { page: PRIMERA_PAGINA, limit: SOLO_UNA } }),
    );
    const empresa = empresas.items[0];
    return `${apiEmpresasUrl}/${encodeURIComponent(empresa?.id ?? '')}/establecimientos`;
  }
}
