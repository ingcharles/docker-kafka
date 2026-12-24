import type { Usuario } from './usuario';
import type { EmpresaSesion } from './empresa-sesion';

export interface Sesion {
  token: string;
  usuario: Usuario;
  permisos: string[];
  empresas?: EmpresaSesion[];
  debeCambiarContrasena?: boolean;
}
