import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ErrorApi, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEmpresa } from '../../aplicacion/interfaces/repositorio-empresa';
import type { DatosEmpresa } from '../../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { AjusteEmpresa } from './interfaces/ajuste-empresa';

const CLAVE_COLOR = 'ride.color';
const ESTADO_NO_ENCONTRADO = 404;
const LIMITE_AJUSTES = 200;

// Adaptador HTTP del puerto RepositorioEmpresa. Token, trazas y errores los ponen los interceptores. El token es el de la
// empresa activa, así que la lista trae solo esa empresa.
@Injectable()
export class RepositorioEmpresaHttp implements RepositorioEmpresa {
  private readonly http = inject(HttpClient);

  async obtenerActiva(): Promise<Empresa | null> {
    const pagina = await firstValueFrom(this.http.get<Pagina<Empresa>>(await this.base(), { params: { page: 0, limit: 1 } }));
    return pagina.items[0] ?? null;
  }

  async actualizar(id: string, datos: DatosEmpresa): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(await this.ruta(id), vaciosANulos(datos)));
  }

  /** Se lee de la lista de ajustes: responde 200 aunque no haya color, a diferencia de pedir la clave sola (404). */
  async obtenerColor(id: string): Promise<string> {
    const ruta = `${await this.ruta(id)}/configuracion`;
    const pagina = await firstValueFrom(this.http.get<Pagina<AjusteEmpresa>>(ruta, { params: { page: 0, limit: LIMITE_AJUSTES } }));
    return pagina.items.find((ajuste) => ajuste.clave === CLAVE_COLOR)?.valor ?? '';
  }

  /** Color vacío = borrar el ajuste; con valor, se cambia si ya existe y se crea si no. */
  async guardarColor(id: string, color: string): Promise<void> {
    const ruta = await this.rutaColor(id);
    if (color === '') {
      await this.borrarColor(ruta);
      return;
    }
    try {
      await firstValueFrom(this.http.patch<unknown>(ruta, { valor: color }));
    } catch (error) {
      if (!(error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO)) {
        throw error;
      }
      await firstValueFrom(this.http.post<unknown>(ruta, { valor: color }));
    }
  }

  private async borrarColor(ruta: string): Promise<void> {
    try {
      await firstValueFrom(this.http.delete<void>(ruta));
    } catch (error) {
      if (!(error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO)) {
        throw error;
      }
    }
  }

  private async base(): Promise<string> {
    return (await obtenerConfiguracion()).apiEmpresasUrl;
  }

  private async ruta(id: string): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(id)}`;
  }

  private async rutaColor(id: string): Promise<string> {
    return `${await this.ruta(id)}/configuracion/${CLAVE_COLOR}`;
  }
}

/** Los textos vacíos se envían como null: la API distingue "sin valor" de una cadena vacía. */
function vaciosANulos(datos: DatosEmpresa): Record<string, unknown> {
  return Object.fromEntries(Object.entries(datos).map(([campo, valor]) => [campo, valor === '' ? null : valor]));
}
