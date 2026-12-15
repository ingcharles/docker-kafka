import { crearErrorApi, crearTraceparent, ESTADO_SIN_CONEXION } from '@__PROJECT__/comun';
import { ErrorAutenticacion } from '../../aplicacion/puertos';
import type { ClienteAutenticacion } from '../../aplicacion/interfaces/cliente-autenticacion';
import type { ConfiguracionShell } from '../../aplicacion/interfaces/configuracion-shell';
import { decodificarJwt } from '../../dominio/jwt/jwt';
import type { PerfilRemoto } from '../../dominio/sesion/interfaces/perfil-remoto';

const ESTADOS_CREDENCIALES_RECHAZADAS = [400, 401, 403];
const ESTADOS_SESION_INVALIDA = [401, 403];
const NOMBRE_POR_DEFECTO = 'Usuario';

// Adaptador HTTP del puerto ClienteAutenticacion. Si tu API usa otros nombres de campos, se ajustan aquí
// (o en camposLogin de config.json); el resto del shell no cambia.
export class ClienteAutenticacionHttp implements ClienteAutenticacion {
  constructor(private readonly configuracion: ConfiguracionShell) {}

  async iniciarSesion(usuario: string, clave: string): Promise<string> {
    const { apiUrl, rutaLogin, camposLogin } = this.configuracion;
    const respuesta = await this.enviar(apiUrl + rutaLogin, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [camposLogin.usuario]: usuario, [camposLogin.clave]: clave }),
    });
    if (ESTADOS_CREDENCIALES_RECHAZADAS.includes(respuesta.status)) {
      throw new ErrorAutenticacion('Usuario o contraseña incorrectos.');
    }
    const datos = await leerJson(respuesta);
    if (!respuesta.ok) {
      throw crearErrorApi(respuesta.status, datos);
    }
    const token = datos['accessToken'] ?? datos['token'];
    if (typeof token !== 'string' || token === '') {
      throw new Error('La API no devolvió un token.');
    }
    return token;
  }

  async obtenerPerfil(token: string): Promise<PerfilRemoto> {
    const { apiUrl, rutaPerfil } = this.configuracion;
    const respuesta = await this.enviar(apiUrl + rutaPerfil, { headers: { Authorization: `Bearer ${token}` } });
    if (ESTADOS_SESION_INVALIDA.includes(respuesta.status)) {
      throw new ErrorAutenticacion('Sesión no válida');
    }
    const datos = await leerJson(respuesta);
    if (!respuesta.ok) {
      throw crearErrorApi(respuesta.status, datos);
    }
    return convertirAPerfil(datos, decodificarJwt(token) ?? {});
  }

  private async enviar(url: string, opciones: RequestInit): Promise<Response> {
    try {
      return await fetch(url, { ...opciones, headers: { ...opciones.headers, traceparent: crearTraceparent() } });
    } catch {
      throw crearErrorApi(ESTADO_SIN_CONEXION, null);
    }
  }
}

/** Acepta nombres en inglés o en español, y los claims del JWT como respaldo. */
function convertirAPerfil(datos: Record<string, unknown>, claims: Record<string, unknown>): PerfilRemoto {
  const usuario = (datos['user'] ?? datos['usuario'] ?? datos) as Record<string, unknown>;
  const nombre = usuario['name'] ?? usuario['nombre'] ?? claims['name'] ?? claims['sub'] ?? NOMBRE_POR_DEFECTO;
  const correo = usuario['email'] ?? usuario['correo'];
  return {
    usuario: { nombre: String(nombre), correo: typeof correo === 'string' ? correo : undefined },
    permisos: leerTextos(datos['permissions'] ?? datos['permisos'] ?? claims['permissions']),
    roles: leerTextos(datos['roles'] ?? datos['rol'] ?? claims['roles'] ?? claims['rol']),
  };
}

function leerTextos(valor: unknown): string[] {
  if (Array.isArray(valor)) {
    return valor.map(String);
  }
  return typeof valor === 'string' ? [valor] : [];
}

async function leerJson(respuesta: Response): Promise<Record<string, unknown>> {
  try {
    const datos: unknown = await respuesta.json();
    return typeof datos === 'object' && datos !== null ? (datos as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}
