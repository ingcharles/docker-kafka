import { crearErrorApi, crearTraceparent, ESTADO_SIN_CONEXION } from '@facturacion-frontend/comun';
import type { ConfiguracionShell } from '../../aplicacion/interfaces/configuracion-shell';
import type { RecuperacionContrasena } from '../../aplicacion/interfaces/recuperacion-contrasena';

// Adaptador HTTP del puerto RecuperacionContrasena (rutas públicas de identidad).
export class RecuperacionContrasenaHttp implements RecuperacionContrasena {
  constructor(private readonly configuracion: ConfiguracionShell) {}

  solicitar(correo: string): Promise<void> {
    return this.enviar(this.configuracion.rutaRecuperarContrasena, { email: correo });
  }

  restablecer(token: string, contrasena: string): Promise<void> {
    return this.enviar(this.configuracion.rutaRestablecerContrasena, { token, passwordNueva: contrasena });
  }

  cambiar(tokenSesion: string, actual: string, nueva: string): Promise<void> {
    return this.enviar(this.configuracion.rutaCambiarContrasena, { passwordActual: actual, passwordNueva: nueva }, 'PATCH', tokenSesion);
  }

  private async enviar(ruta: string, cuerpo: Record<string, string>, metodo = 'POST', tokenSesion?: string): Promise<void> {
    let respuesta: Response;
    try {
      respuesta = await fetch(this.configuracion.apiUrl + ruta, {
        method: metodo,
        headers: {
          'Content-Type': 'application/json',
          traceparent: crearTraceparent(),
          ...(tokenSesion ? { Authorization: `Bearer ${tokenSesion}` } : {}),
        },
        body: JSON.stringify(cuerpo),
      });
    } catch {
      throw crearErrorApi(ESTADO_SIN_CONEXION, null);
    }
    if (!respuesta.ok) {
      throw crearErrorApi(respuesta.status, await respuesta.json().catch(() => null));
    }
  }
}
