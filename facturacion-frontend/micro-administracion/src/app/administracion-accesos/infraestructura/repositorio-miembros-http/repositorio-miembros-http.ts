import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioMiembros } from '../../aplicacion/interfaces/repositorio-miembros';
import type { AlcanceMiembro } from '../../dominio/accesos/interfaces/alcance-miembro';
import type { FiltroMiembros } from '../../dominio/accesos/interfaces/filtro-miembros';
import type { Miembro } from '../../dominio/accesos/interfaces/miembro';
import type { NuevoMiembro } from '../../dominio/accesos/interfaces/nuevo-miembro';
import { obtenerConfiguracion } from '../configuracion/configuracion';

/** Un código vacío se envía como null: sin restricción. */
function sinVacio(codigo: string): string | null {
  return codigo === '' ? null : codigo;
}

// Adaptador HTTP del puerto RepositorioMiembros. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioMiembrosHttp implements RepositorioMiembros {
  private readonly http = inject(HttpClient);

  async listar(ruc: string, consulta: ConsultaPagina, filtros: FiltroMiembros): Promise<Pagina<Miembro>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Miembro>>(await this.ruta(ruc), { params }));
  }

  async agregar(ruc: string, datos: NuevoMiembro): Promise<void> {
    const cuerpo = { email: datos.email, nombres: sinVacio(datos.nombres), apellidos: sinVacio(datos.apellidos), rol: datos.rol, establecimiento: sinVacio(datos.alcance.establecimiento), puntoEmision: sinVacio(datos.alcance.puntoEmision) };
    await firstValueFrom(this.http.post<unknown>(await this.ruta(ruc), cuerpo));
  }

  async cambiarAcceso(ruc: string, usuarioId: string, rol: string, alcance: AlcanceMiembro): Promise<void> {
    const cuerpo = { rol, establecimiento: sinVacio(alcance.establecimiento), puntoEmision: sinVacio(alcance.puntoEmision) };
    await firstValueFrom(this.http.patch<unknown>(`${await this.ruta(ruc)}/${encodeURIComponent(usuarioId)}`, cuerpo));
  }

  async revocar(ruc: string, usuarioId: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(`${await this.ruta(ruc)}/${encodeURIComponent(usuarioId)}`));
  }

  private async ruta(ruc: string): Promise<string> {
    const { apiIdentidadUrl } = await obtenerConfiguracion();
    return `${apiIdentidadUrl}/empresas/${encodeURIComponent(ruc)}/usuarios`;
  }
}
