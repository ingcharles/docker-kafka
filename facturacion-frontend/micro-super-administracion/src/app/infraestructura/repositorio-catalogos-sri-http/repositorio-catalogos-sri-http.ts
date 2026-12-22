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
import type { TokenPlataforma } from './interfaces/token-plataforma';

const RUTA_TOKEN_PLATAFORMA = '/usuarios/me/token-plataforma';
/** El token de plataforma se renueva un minuto antes de vencer. */
const MARGEN_RENOVACION_MS = 60_000;

// Adaptador HTTP del puerto RepositorioCatalogosSri. Leer y escribir usan el token de plataforma: los catálogos no son de una empresa.
@Injectable()
export class RepositorioCatalogosSriHttp implements RepositorioCatalogosSri {
  private readonly http = inject(HttpClient);
  private tokenPlataforma: TokenPlataforma | null = null;

  async listarCatalogos(): Promise<readonly string[]> {
    return firstValueFrom(this.http.get<string[]>(await this.base(), { headers: await this.cabecerasDePlataforma() }));
  }

  async listarColumnas(catalogo: string): Promise<readonly ColumnaCatalogo[]> {
    return firstValueFrom(
      this.http.get<ColumnaCatalogo[]>(`${await this.ruta(catalogo)}/columnas`, { headers: await this.cabecerasDePlataforma() }),
    );
  }

  async listarFilas(catalogo: string, consulta: ConsultaPagina, filtros: FiltroFilasCatalogo): Promise<Pagina<FilaCatalogo>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(
      this.http.get<Pagina<FilaCatalogo>>(await this.ruta(catalogo), { params, headers: await this.cabecerasDePlataforma() }),
    );
  }

  async registrar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.ruta(catalogo), cuerpo, { headers: await this.cabecerasDePlataforma() }));
  }

  async actualizar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(await this.ruta(catalogo), cuerpo, { headers: await this.cabecerasDePlataforma() }));
  }

  async cambiarEstado(catalogo: string, claves: Readonly<Record<string, unknown>>, activo: boolean): Promise<void> {
    await firstValueFrom(
      this.http.patch<unknown>(`${await this.ruta(catalogo)}/estado`, { ...claves, [COLUMNA_ACTIVO]: activo }, {
        headers: await this.cabecerasDePlataforma(),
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

  private async cabecerasDePlataforma(): Promise<HttpHeaders> {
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
