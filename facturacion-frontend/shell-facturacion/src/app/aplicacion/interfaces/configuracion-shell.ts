import type { PermisosPorRol } from '../../dominio/sesion/tipos/permisos-por-rol';
import type { ConfiguracionTelemetria } from './configuracion-telemetria';

/** public/config.json: se lee al arrancar (en el contenedor se genera desde variables de entorno). */
export interface ConfiguracionShell {
  apiUrl: string;
  rutaLogin: string;
  rutaPerfil: string;
  /** Ruta de `GET /usuarios/me/menu`: si se indica, el menú, los iconos y los permisos salen de la API; si no, de mfes.json y menu.json. */
  rutaMenu?: string;
  /** Ruta para pedir el token de una empresa; `{ruc}` se reemplaza por el RUC. */
  rutaTokenEmpresa?: string;
  /** Ruta (o URL completa) del color de una empresa; `{ruc}` se reemplaza por el RUC. Sin ella, no cambia el color. */
  rutaApariencia?: string;
  /** Rutas públicas para pedir el enlace y para definir la contraseña. */
  rutaRecuperarContrasena: string;
  rutaRestablecerContrasena: string;
  rutaCambiarContrasena: string;
  /** 'portada' muestra las tarjetas de módulos; 'primera' abre la primera pantalla permitida. */
  pantallaInicial: 'portada' | 'primera';
  /** Nombres de los campos del login en la API. */
  camposLogin: { usuario: string; clave: string };
  ayudaLogin?: string;
  permisosPorRol?: PermisosPorRol;
  colorMarca?: string;
  telemetria?: ConfiguracionTelemetria;
}
