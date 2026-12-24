import type { Usuario } from './usuario';
import type { EmpresaSesion } from './empresa-sesion';

/** Perfil que devuelve la API, ya traducido a nombres propios por el adaptador HTTP. */
export interface PerfilRemoto {
  usuario: Usuario;
  permisos: string[];
  roles: string[];
  empresas?: EmpresaSesion[];
  /** La cuenta todavía usa la contraseña inicial: antes de entrar debe cambiarla. */
  debeCambiarContrasena?: boolean;
}
