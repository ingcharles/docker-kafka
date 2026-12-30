import { Injectable, inject } from '@angular/core';
import { crearTraceparent } from '@facturacion-frontend/comun';
import type { Apariencia } from '../../aplicacion/interfaces/apariencia';
import type { FuenteApariencia } from '../../aplicacion/interfaces/fuente-apariencia';
import { CONFIGURACION_SHELL } from '../../aplicacion/puertos';

const URL_ABSOLUTA = /^https?:\/\//;
const INICIO_DE_LOGO = /^data:image\/(png|jpeg);base64,/;

// Adaptador HTTP del puerto FuenteApariencia: GET con el token de la empresa; la API responde { claseColor, logo }.
@Injectable()
export class FuenteAparienciaHttp implements FuenteApariencia {
  private readonly configuracion = inject(CONFIGURACION_SHELL);

  async obtener(ruc: string, tokenEmpresa: string): Promise<Apariencia | null> {
    const ruta = (this.configuracion.rutaApariencia ?? '').replace('{ruc}', encodeURIComponent(ruc));
    const url = URL_ABSOLUTA.test(ruta) ? ruta : this.configuracion.apiUrl + ruta;
    const respuesta = await fetch(url, { headers: { Authorization: `Bearer ${tokenEmpresa}`, traceparent: crearTraceparent() } });
    if (!respuesta.ok) {
      return null;
    }
    const datos = (await respuesta.json()) as { claseColor?: unknown; logo?: unknown };
    return {
      claseColor: typeof datos.claseColor === 'string' ? datos.claseColor : null,
      logo: typeof datos.logo === 'string' && INICIO_DE_LOGO.test(datos.logo) ? datos.logo : null,
    };
  }
}
