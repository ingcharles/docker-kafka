import type { Usuario } from './usuario';
import type { EmpresaSesion } from './empresa-sesion';

/** Perfil que devuelve la API, ya traducido a nombres propios por el adaptador HTTP. */
export interface PerfilRemoto {
  usuario: Usuario;
  permisos: string[];
  roles: string[];
  /** La primera página; las demás se piden al bajar en el selector. */
  empresas?: EmpresaSesion[];
  hayMasEmpresas?: boolean;
  /** La cuenta todavía usa la contraseña inicial: antes de entrar debe cambiarla. */
  debeCambiarContrasena?: boolean;
}
