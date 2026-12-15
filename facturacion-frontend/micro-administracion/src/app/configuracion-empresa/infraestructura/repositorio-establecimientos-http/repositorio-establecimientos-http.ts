import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEstablecimientos } from '../../aplicacion/interfaces/repositorio-establecimientos';
import type { DatosEstablecimiento } from '../../dominio/establecimiento/interfaces/datos-establecimiento';
import type { DatosPuntoEmision } from '../../dominio/establecimiento/interfaces/datos-punto-emision';
import type { Establecimiento } from '../../dominio/establecimiento/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/establecimiento/interfaces/punto-emision';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioEstablecimientos. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioEstablecimientosHttp implements RepositorioEstablecimientos {
  private readonly http = inject(HttpClient);

  async listar(empresaId: string, consulta: ConsultaPagina): Promise<Pagina<Establecimiento>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<Establecimiento>>(await this.base(empresaId), { params }));
  }

  async crear(empresaId: string, datos: DatosEstablecimiento): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.base(empresaId), datos));
  }

  async actualizar(empresaId: string, id: string, datos: Omit<DatosEstablecimiento, 'codigo'>): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(`${await this.base(empresaId)}/${encodeURIComponent(id)}`, datos));
  }

  async listarPuntos(empresaId: string, establecimientoId: string, consulta: ConsultaPagina): Promise<Pagina<PuntoEmision>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<PuntoEmision>>(await this.rutaPuntos(empresaId, establecimientoId), { params }));
  }

  async crearPunto(empresaId: string, establecimientoId: string, datos: DatosPuntoEmision): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.rutaPuntos(empresaId, establecimientoId), vacioANulo(datos)));
  }

  async actualizarPunto(empresaId: string, establecimientoId: string, id: string, datos: Omit<DatosPuntoEmision, 'codigo'>): Promise<void> {
    const ruta = `${await this.rutaPuntos(empresaId, establecimientoId)}/${encodeURIComponent(id)}`;
    await firstValueFrom(this.http.put<unknown>(ruta, vacioANulo(datos)));
  }

  private async base(empresaId: string): Promise<string> {
    const { apiEmpresasUrl } = await obtenerConfiguracion();
    return `${apiEmpresasUrl}/${encodeURIComponent(empresaId)}/establecimientos`;
  }

  private async rutaPuntos(empresaId: string, establecimientoId: string): Promise<string> {
    return `${await this.base(empresaId)}/${encodeURIComponent(establecimientoId)}/puntos-emision`;
  }
}

/** La descripción vacía se envía como null. */
function vacioANulo<T extends { descripcion: string }>(datos: T): Omit<T, 'descripcion'> & { descripcion: string | null } {
  return { ...datos, descripcion: datos.descripcion === '' ? null : datos.descripcion };
}
