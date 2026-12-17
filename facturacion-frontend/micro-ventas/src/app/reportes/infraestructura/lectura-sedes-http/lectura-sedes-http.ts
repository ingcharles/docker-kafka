import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, recorrerPaginas, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { LecturaSedes } from '../../aplicacion/interfaces/lectura-sedes';
import type { Establecimiento } from '../../dominio/sede/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/sede/interfaces/punto-emision';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { ConEstado } from './interfaces/con-estado';
import type { EmpresaActiva } from './interfaces/empresa-activa';

const PAGINA_EMPRESA_ACTIVA = { page: 0, limit: 1 };

// Adaptador HTTP de los establecimientos y puntos de emisión (firma-electronica-service). El token es de la empresa
// activa: /empresas devuelve solo esa. La API no filtra por estado: se dejan los activos (son pocos por empresa).
@Injectable()
export class LecturaSedesHttp implements LecturaSedes {
  private readonly http = inject(HttpClient);

  async listarEstablecimientos(): Promise<readonly Establecimiento[]> {
    return this.listarActivos<Establecimiento>(`${await this.rutaEmpresa()}/establecimientos`);
  }

  async listarPuntos(establecimientoId: string): Promise<readonly PuntoEmision[]> {
    return this.listarActivos<PuntoEmision>(`${await this.rutaEmpresa()}/establecimientos/${encodeURIComponent(establecimientoId)}/puntos-emision`);
  }

  private async listarActivos<T>(ruta: string): Promise<T[]> {
    const todos = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<T & ConEstado>>(ruta, { params: Object.fromEntries(armarParametros(consulta, {})) })),
    );
    return todos.filter((elemento) => elemento.activo);
  }

  private async rutaEmpresa(): Promise<string> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    const pagina = await firstValueFrom(this.http.get<Pagina<EmpresaActiva>>(apiEmpresasUrl, { params: PAGINA_EMPRESA_ACTIVA }));
    const empresa = pagina.items[0];
    if (!empresa) {
      throw new Error('No hay una empresa activa.');
    }
    return `${apiEmpresasUrl}/${encodeURIComponent(empresa.id)}`;
  }
}
