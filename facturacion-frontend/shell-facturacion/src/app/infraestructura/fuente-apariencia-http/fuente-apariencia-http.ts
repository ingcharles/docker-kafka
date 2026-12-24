import { Injectable, inject } from '@angular/core';
import { crearTraceparent } from '@facturacion-frontend/comun';
import type { FuenteApariencia } from '../../aplicacion/interfaces/fuente-apariencia';
import { CONFIGURACION_SHELL } from '../../aplicacion/puertos';

const URL_ABSOLUTA = /^https?:\/\//;

// Adaptador HTTP del puerto FuenteApariencia: GET con el token de la empresa; la API responde { claseColor }.
@Injectable()
export class FuenteAparienciaHttp implements FuenteApariencia {
  private readonly configuracion = inject(CONFIGURACION_SHELL);

  async obtener(ruc: string, tokenEmpresa: string): Promise<string | null> {
    const ruta = (this.configuracion.rutaApariencia ?? '').replace('{ruc}', encodeURIComponent(ruc));
    const url = URL_ABSOLUTA.test(ruta) ? ruta : this.configuracion.apiUrl + ruta;
    const respuesta = await fetch(url, { headers: { Authorization: `Bearer ${tokenEmpresa}`, traceparent: crearTraceparent() } });
    if (!respuesta.ok) {
      return null;
    }
    const datos = (await respuesta.json()) as { claseColor?: unknown };
    return typeof datos.claseColor === 'string' ? datos.claseColor : null;
  }
}
