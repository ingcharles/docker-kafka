import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioMenu } from '../../aplicacion/interfaces/repositorio-menu';
import type { DatosModulo } from '../../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../../dominio/plataforma/interfaces/filtro-modulos';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto RepositorioMenu. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioMenuHttp implements RepositorioMenu {
  private readonly http = inject(HttpClient);

  async listarModulos(consulta: ConsultaPagina, filtros: FiltroModulos): Promise<Pagina<ModuloMenu>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<ModuloMenu>>(await this.base(), { params }));
  }

  async crearModulo(datos: DatosModulo): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.base(), vaciosANulos(datos)));
  }

  async actualizarModulo(codigo: string, datos: Omit<DatosModulo, 'codigo'>): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(await this.rutaModulo(codigo), vaciosANulos(datos)));
  }

  async eliminarModulo(codigo: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(await this.rutaModulo(codigo)));
  }

  async listarOpciones(modulo: string, consulta: ConsultaPagina): Promise<Pagina<OpcionMenu>> {
    const params = Object.fromEntries(armarParametros(consulta));
    return firstValueFrom(this.http.get<Pagina<OpcionMenu>>(`${await this.rutaModulo(modulo)}/opciones`, { params }));
  }

  async crearOpcion(modulo: string, datos: DatosOpcion): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(`${await this.rutaModulo(modulo)}/opciones`, vaciosANulos(datos)));
  }

  async actualizarOpcion(modulo: string, ruta: string, datos: Omit<DatosOpcion, 'ruta'>): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(await this.rutaOpcion(modulo, ruta), vaciosANulos(datos)));
  }

  async eliminarOpcion(modulo: string, ruta: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(await this.rutaOpcion(modulo, ruta)));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/accesos/modulos`;
  }

  private async rutaModulo(modulo: string): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(modulo)}`;
  }

  /** La ruta lleva `/` entre niveles y el servidor la espera así: se codifica cada tramo, no el separador. */
  private async rutaOpcion(modulo: string, ruta: string): Promise<string> {
    return `${await this.rutaModulo(modulo)}/opciones/${ruta.split('/').map(encodeURIComponent).join('/')}`;
  }
}

/** Un icono vacío se manda como ausente: la API lo guarda sin icono. */
function vaciosANulos<T extends object>(datos: T): T {
  return Object.fromEntries(Object.entries(datos).map(([clave, valor]) => [clave, valor === '' ? null : valor])) as T;
}
