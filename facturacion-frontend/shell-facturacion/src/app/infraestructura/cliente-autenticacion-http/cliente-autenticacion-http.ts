import { crearErrorApi, crearTraceparent, ESTADO_SIN_CONEXION, ROL } from '@facturacion-frontend/comun';
import { ErrorAutenticacion } from '../../aplicacion/puertos';
import type { ClienteAutenticacion } from '../../aplicacion/interfaces/cliente-autenticacion';
import type { ConfiguracionShell } from '../../aplicacion/interfaces/configuracion-shell';
import { decodificarJwt } from '../../dominio/jwt/jwt';
import type { EmpresaSesion } from '../../dominio/sesion/interfaces/empresa-sesion';
import type { PerfilRemoto } from '../../dominio/sesion/interfaces/perfil-remoto';

const ESTADOS_CREDENCIALES_RECHAZADAS = [400, 401, 403];
const ESTADOS_SESION_INVALIDA = [401, 403];
const NOMBRE_POR_DEFECTO = 'Usuario';
const LIMITE_EMPRESAS = 200;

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
    const perfil = convertirAPerfil(datos, decodificarJwt(token) ?? {});
    const empresas = await this.obtenerEmpresas(token);
    const rolesEnEmpresas = empresas.map((empresa) => empresa.rol);
    return { ...perfil, roles: [...new Set([ROL.USUARIO, ...perfil.roles, ...rolesEnEmpresas])], empresas };
  }

  /** Las empresas del usuario y su rol en cada una (una página de hasta 200). */
  private async obtenerEmpresas(token: string): Promise<EmpresaSesion[]> {
    const { apiUrl, rutaPerfil } = this.configuracion;
    const respuesta = await this.enviar(`${apiUrl}${rutaPerfil}/empresas?limit=${LIMITE_EMPRESAS}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!respuesta.ok) {
      return [];
    }
    const datos = await leerJson(respuesta);
    const items = Array.isArray(datos['items']) ? (datos['items'] as Record<string, unknown>[]) : [];
    return items.flatMap((item) => (typeof item['ruc'] === 'string' && typeof item['rol'] === 'string' ? [{ ruc: item['ruc'], rol: item['rol'], ...(typeof item['razonSocial'] === 'string' ? { razonSocial: item['razonSocial'] } : {}) }] : []));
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
  const nombres = usuario['nombres'];
  const nombreCompleto =
    typeof nombres === 'string' ? [nombres, usuario['apellidos']].filter((parte) => typeof parte === 'string' && parte !== '').join(' ') : undefined;
  const nombre = usuario['name'] ?? usuario['nombre'] ?? nombreCompleto ?? claims['name'] ?? claims['sub'] ?? NOMBRE_POR_DEFECTO;
  const correo = usuario['email'] ?? usuario['correo'];
  return {
    usuario: { nombre: String(nombre), correo: typeof correo === 'string' ? correo : undefined },
    debeCambiarContrasena: usuario['debeCambiarContrasena'] === true,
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
