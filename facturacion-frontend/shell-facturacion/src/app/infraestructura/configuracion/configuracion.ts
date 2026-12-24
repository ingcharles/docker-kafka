import type { ConfiguracionShell } from '../../aplicacion/interfaces/configuracion-shell';

// Configuración en tiempo de ejecución (factor III): la misma compilación sirve para todos los ambientes.
// En el contenedor, /config.json se genera desde variables de entorno al arrancar (despliegue/40-configuracion.sh).
const RUTA_CONFIGURACION = '/config.json';

const POR_DEFECTO: ConfiguracionShell = {
  apiUrl: '',
  rutaLogin: '/auth/login',
  rutaPerfil: '/auth/me',
  rutaRecuperarContrasena: '/identidad/api/v1/usuarios/recuperar-password',
  rutaRestablecerContrasena: '/identidad/api/v1/usuarios/restablecer-password',
  rutaCambiarContrasena: '/identidad/api/v1/usuarios/me/password',
  pantallaInicial: 'portada',
  camposLogin: { usuario: 'username', clave: 'password' },
};

export async function cargarConfiguracion(): Promise<ConfiguracionShell> {
  const respuesta = await fetch(RUTA_CONFIGURACION, { cache: 'no-store' });
  if (!respuesta.ok) {
    throw new Error(`No se pudo leer ${RUTA_CONFIGURACION} (estado ${respuesta.status}).`);
  }
  return { ...POR_DEFECTO, ...((await respuesta.json()) as Partial<ConfiguracionShell>) };
}
