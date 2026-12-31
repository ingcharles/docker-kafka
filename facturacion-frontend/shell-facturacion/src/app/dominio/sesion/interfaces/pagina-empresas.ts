import type { EmpresaSesion } from './empresa-sesion';

/** Una página de las empresas del usuario y si quedan más por pedir. */
export interface PaginaEmpresas {
  empresas: EmpresaSesion[];
  hayMas: boolean;
}
