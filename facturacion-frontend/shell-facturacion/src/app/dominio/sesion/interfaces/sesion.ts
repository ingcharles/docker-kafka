import type { Usuario } from './usuario';
import type { EmpresaSesion } from './empresa-sesion';

export interface Sesion {
  token: string;
  usuario: Usuario;
  permisos: string[];
  /** Las empresas cargadas hasta ahora (crece por páginas). */
  empresas?: EmpresaSesion[];
  paginasEmpresas?: number;
  hayMasEmpresas?: boolean;
  debeCambiarContrasena?: boolean;
}
