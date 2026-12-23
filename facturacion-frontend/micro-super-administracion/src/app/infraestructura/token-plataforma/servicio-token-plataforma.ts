import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { TokenPlataforma } from './interfaces/token-plataforma';

const RUTA_TOKEN_PLATAFORMA = '/usuarios/me/token-plataforma';
/** El token de plataforma se renueva un minuto antes de vencer. */
const MARGEN_RENOVACION_MS = 60_000;

/** El token de super administrador de la plataforma (no es de una empresa): lo piden los catálogos y el alta de empresas. */
@Injectable({ providedIn: 'root' })
export class ServicioTokenPlataforma {
  private readonly http = inject(HttpClient);
  private tokenPlataforma: TokenPlataforma | null = null;

  async obtenerCabeceras(): Promise<HttpHeaders> {
    return new HttpHeaders({ Authorization: `Bearer ${await this.obtenerToken()}` });
  }

  private async obtenerToken(): Promise<string> {
    const vigente = this.tokenPlataforma;
    if (vigente !== null && Date.parse(vigente.expiraEn) - Date.now() > MARGEN_RENOVACION_MS) {
      return vigente.token;
    }
    const { apiUrl } = await obtenerConfiguracion();
    this.tokenPlataforma = await firstValueFrom(this.http.post<TokenPlataforma>(`${apiUrl}${RUTA_TOKEN_PLATAFORMA}`, {}));
    return this.tokenPlataforma.token;
  }
}
