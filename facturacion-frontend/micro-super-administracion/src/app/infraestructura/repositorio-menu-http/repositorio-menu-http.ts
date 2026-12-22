import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioMenu } from '../../aplicacion/interfaces/repositorio-menu';
import type { DatosModulo } from '../../dominio/plataforma/interfaces/datos-modulo';
import type { DatosOpcion } from '../../dominio/plataforma/interfaces/datos-opcion';
import type { FiltroModulos } from '../../dominio/plataforma/interfaces/filtro-modulos';
import type { FiltroOpciones } from '../../dominio/plataforma/interfaces/filtro-opciones';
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

  async listarOpciones(consulta: ConsultaPagina, filtros: FiltroOpciones): Promise<Pagina<OpcionMenu>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<OpcionMenu>>(await this.rutaOpciones(), { params }));
  }

  async crearOpcion(datos: DatosOpcion): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.rutaOpciones(), vaciosANulos(datos)));
  }

  async actualizarOpcion(codigo: string, datos: Omit<DatosOpcion, 'codigo'>): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(await this.rutaOpcion(codigo), vaciosANulos(datos)));
  }

  async eliminarOpcion(codigo: string): Promise<void> {
    await firstValueFrom(this.http.delete<void>(await this.rutaOpcion(codigo)));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/accesos/modulos`;
  }

  private async rutaModulo(modulo: string): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(modulo)}`;
  }

  private async rutaOpciones(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/accesos/opciones-menu`;
  }

  private async rutaOpcion(codigo: string): Promise<string> {
    return `${await this.rutaOpciones()}/${encodeURIComponent(codigo)}`;
  }
}

/** Un icono vacío se manda como ausente: la API lo guarda sin icono. */
function vaciosANulos<T extends object>(datos: T): T {
  return Object.fromEntries(Object.entries(datos).map(([clave, valor]) => [clave, valor === '' ? null : valor])) as T;
}
