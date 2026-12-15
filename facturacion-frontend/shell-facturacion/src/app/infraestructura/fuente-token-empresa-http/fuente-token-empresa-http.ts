import { Injectable, inject } from '@angular/core';
import { crearErrorApi, crearTraceparent, ESTADO_SIN_CONEXION } from '@facturacion-frontend/comun';
import { CONFIGURACION_SHELL, ErrorAutenticacion } from '../../aplicacion/puertos';
import type { FuenteTokenEmpresa } from '../../aplicacion/interfaces/fuente-token-empresa';
import type { TokenEmpresa } from '../../dominio/sesion/interfaces/token-empresa';

const RUTA_POR_DEFECTO = '/identidad/api/v1/usuarios/me/empresas/{ruc}/token';
const ESTADOS_SESION_INVALIDA = [401];

// Adaptador HTTP del puerto FuenteTokenEmpresa: POST con la sesión; la API responde { token, expiraEn, ruc, rol }.
@Injectable()
export class FuenteTokenEmpresaHttp implements FuenteTokenEmpresa {
  private readonly configuracion = inject(CONFIGURACION_SHELL);

  async obtener(ruc: string, tokenSesion: string): Promise<TokenEmpresa> {
    const ruta = (this.configuracion.rutaTokenEmpresa || RUTA_POR_DEFECTO).replace('{ruc}', encodeURIComponent(ruc));
    let respuesta: Response;
    try {
      respuesta = await fetch(this.configuracion.apiUrl + ruta, {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenSesion}`, 'Content-Type': 'application/json', traceparent: crearTraceparent() },
        body: '{}',
      });
    } catch {
      throw crearErrorApi(ESTADO_SIN_CONEXION, null);
    }
    const datos = (await respuesta.json().catch(() => ({}))) as Record<string, unknown>;
    if (ESTADOS_SESION_INVALIDA.includes(respuesta.status)) {
      throw new ErrorAutenticacion('Sesión no válida');
    }
    if (!respuesta.ok) {
      throw crearErrorApi(respuesta.status, datos);
    }
    const venceEn = typeof datos['expiraEn'] === 'string' ? Date.parse(datos['expiraEn']) : Number.NaN;
    if (typeof datos['token'] !== 'string' || Number.isNaN(venceEn)) {
      throw new Error('La API no devolvió un token de empresa válido.');
    }
    return { ruc, token: datos['token'], venceEn };
  }
}
