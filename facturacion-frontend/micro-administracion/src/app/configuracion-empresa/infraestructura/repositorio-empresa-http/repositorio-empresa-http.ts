import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { ErrorApi, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioEmpresa } from '../../aplicacion/interfaces/repositorio-empresa';
import type { ColoresEmpresa } from '../../dominio/empresa/interfaces/colores-empresa';
import type { DatosEmpresa } from '../../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { AjusteEmpresa } from './interfaces/ajuste-empresa';

const CLAVE_COLOR_RIDE = 'empresa.color1';
const CLAVE_COLOR_INTERFAZ = 'empresa.color_clase';
const CLAVE_ANCHO_TICKET = 'empresa.ancho_ticket';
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

  /** Se leen de la lista de ajustes: responde 200 aunque no haya color, a diferencia de pedir la clave sola (404). */
  async obtenerColores(id: string): Promise<ColoresEmpresa> {
    const ruta = `${await this.ruta(id)}/configuracion`;
    const pagina = await firstValueFrom(this.http.get<Pagina<AjusteEmpresa>>(ruta, { params: { page: 0, limit: LIMITE_AJUSTES } }));
    const leer = (clave: string): string => pagina.items.find((ajuste) => ajuste.clave === clave)?.valor ?? '';
    return { ride: leer(CLAVE_COLOR_RIDE), interfaz: leer(CLAVE_COLOR_INTERFAZ), anchoTicket: leer(CLAVE_ANCHO_TICKET) };
  }

  guardarColorRide(id: string, color: string): Promise<void> {
    return this.guardarAjuste(id, CLAVE_COLOR_RIDE, color);
  }

  guardarColorInterfaz(id: string, codigo: string): Promise<void> {
    return this.guardarAjuste(id, CLAVE_COLOR_INTERFAZ, codigo);
  }

  guardarAnchoTicket(id: string, milimetros: string): Promise<void> {
    return this.guardarAjuste(id, CLAVE_ANCHO_TICKET, milimetros);
  }

  /** Valor vacío = borrar el ajuste; con valor, se cambia si ya existe y se crea si no. */
  private async guardarAjuste(id: string, clave: string, valor: string): Promise<void> {
    const ruta = `${await this.ruta(id)}/configuracion/${clave}`;
    if (valor === '') {
      await this.borrarAjuste(ruta);
      return;
    }
    try {
      await firstValueFrom(this.http.patch<unknown>(ruta, { valor }));
    } catch (error) {
      if (!(error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO)) {
        throw error;
      }
      await firstValueFrom(this.http.post<unknown>(ruta, { valor }));
    }
  }

  private async borrarAjuste(ruta: string): Promise<void> {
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
}

/** Los textos vacíos se envían como null: la API distingue "sin valor" de una cadena vacía. */
function vaciosANulos(datos: DatosEmpresa): Record<string, unknown> {
  return Object.fromEntries(Object.entries(datos).map(([campo, valor]) => [campo, valor === '' ? null : valor]));
}
