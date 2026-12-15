import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, recorrerPaginas, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { LecturaEmisor } from '../../aplicacion/interfaces/lectura-emisor';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { Establecimiento } from '../../dominio/emisor/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/emisor/interfaces/punto-emision';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { ConEstado } from './interfaces/con-estado';

const PAGINA_EMPRESA_ACTIVA = { page: 0, limit: 1 };

// Adaptador HTTP del emisor (firma-electronica-service). El token es de la empresa activa: /empresas devuelve solo esa.
@Injectable()
export class RepositorioEmisorHttp implements LecturaEmisor {
  private readonly http = inject(HttpClient);

  async obtenerEmpresa(): Promise<EmpresaEmisora | null> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    const pagina = await firstValueFrom(this.http.get<Pagina<EmpresaEmisora>>(apiEmpresasUrl, { params: PAGINA_EMPRESA_ACTIVA }));
    return pagina.items[0] ?? null;
  }

  async listarEstablecimientos(empresaId: string): Promise<readonly Establecimiento[]> {
    return this.listarActivos<Establecimiento>(`${await this.rutaEmpresa(empresaId)}/establecimientos`);
  }

  async listarPuntos(empresaId: string, establecimientoId: string): Promise<readonly PuntoEmision[]> {
    const ruta = `${await this.rutaEmpresa(empresaId)}/establecimientos/${encodeURIComponent(establecimientoId)}/puntos-emision`;
    return this.listarActivos<PuntoEmision>(ruta);
  }

  /** La API no filtra por estado: se recorren las páginas y se dejan los activos (son pocos por empresa). */
  private async listarActivos<T>(ruta: string): Promise<T[]> {
    const todos = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<T & ConEstado>>(ruta, { params: Object.fromEntries(armarParametros(consulta, {})) })),
    );
    return todos.filter((elemento) => elemento.activo);
  }

  private async rutaEmpresa(empresaId: string): Promise<string> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    return `${apiEmpresasUrl}/${encodeURIComponent(empresaId)}`;
  }
}
