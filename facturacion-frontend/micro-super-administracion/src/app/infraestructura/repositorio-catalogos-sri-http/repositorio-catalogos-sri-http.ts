import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioCatalogosSri } from '../../aplicacion/interfaces/repositorio-catalogos-sri';
import { COLUMNA_ACTIVO } from '../../dominio/catalogos/catalogos';
import type { ColumnaCatalogo } from '../../dominio/catalogos/interfaces/columna-catalogo';
import type { FilaCatalogo } from '../../dominio/catalogos/tipos/fila-catalogo';
import type { FiltroFilasCatalogo } from '../../dominio/catalogos/interfaces/filtro-filas-catalogo';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import { obtenerCredencialEmpresa } from '../puente-shell/puente-shell';
import type { TokenPlataforma } from './interfaces/token-plataforma';

export const MENSAJE_SIN_EMPRESA = 'Elige una empresa en la barra superior para consultar los catálogos.';
const RUTA_TOKEN_PLATAFORMA = '/usuarios/me/token-plataforma';
/** El token de plataforma se renueva un minuto antes de vencer. */
const MARGEN_RENOVACION_MS = 60_000;

// Adaptador HTTP del puerto RepositorioCatalogosSri. Leer usa el token de la empresa activa; escribir, el de plataforma.
@Injectable()
export class RepositorioCatalogosSriHttp implements RepositorioCatalogosSri {
  private readonly http = inject(HttpClient);
  private tokenPlataforma: TokenPlataforma | null = null;

  async listarCatalogos(): Promise<readonly string[]> {
    return firstValueFrom(this.http.get<string[]>(await this.base(), { headers: await this.cabecerasDeLectura() }));
  }

  async listarColumnas(catalogo: string): Promise<readonly ColumnaCatalogo[]> {
    return firstValueFrom(
      this.http.get<ColumnaCatalogo[]>(`${await this.ruta(catalogo)}/columnas`, { headers: await this.cabecerasDeLectura() }),
    );
  }

  async listarFilas(catalogo: string, consulta: ConsultaPagina, filtros: FiltroFilasCatalogo): Promise<Pagina<FilaCatalogo>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(
      this.http.get<Pagina<FilaCatalogo>>(await this.ruta(catalogo), { params, headers: await this.cabecerasDeLectura() }),
    );
  }

  async registrar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.ruta(catalogo), cuerpo, { headers: await this.cabecerasDeEscritura() }));
  }

  async actualizar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(await this.ruta(catalogo), cuerpo, { headers: await this.cabecerasDeEscritura() }));
  }

  async cambiarEstado(catalogo: string, claves: Readonly<Record<string, unknown>>, activo: boolean): Promise<void> {
    await firstValueFrom(
      this.http.patch<unknown>(`${await this.ruta(catalogo)}/estado`, { ...claves, [COLUMNA_ACTIVO]: activo }, {
        headers: await this.cabecerasDeEscritura(),
      }),
    );
  }

  private async base(): Promise<string> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    return apiCatalogosUrl;
  }

  private async ruta(catalogo: string): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(catalogo)}`;
  }

  private async cabecerasDeLectura(): Promise<HttpHeaders> {
    const credencial = await obtenerCredencialEmpresa();
    if (credencial === null) {
      throw new Error(MENSAJE_SIN_EMPRESA);
    }
    return new HttpHeaders({ Authorization: `Bearer ${credencial.token}` });
  }

  private async cabecerasDeEscritura(): Promise<HttpHeaders> {
    return new HttpHeaders({ Authorization: `Bearer ${await this.obtenerTokenPlataforma()}` });
  }

  private async obtenerTokenPlataforma(): Promise<string> {
    const vigente = this.tokenPlataforma;
    if (vigente !== null && Date.parse(vigente.expiraEn) - Date.now() > MARGEN_RENOVACION_MS) {
      return vigente.token;
    }
    const { apiUrl } = await obtenerConfiguracion();
    this.tokenPlataforma = await firstValueFrom(this.http.post<TokenPlataforma>(`${apiUrl}${RUTA_TOKEN_PLATAFORMA}`, {}));
    return this.tokenPlataforma.token;
  }
}
