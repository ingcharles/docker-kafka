import type { ResultadoMenu } from '../../dominio/menu/interfaces/resultado-menu';

export interface FuenteMenu {
  /** `ruc` = empresa activa: con ella se suman los permisos de su rol allí. */
  cargarGrupos(permisos: readonly string[], ruc?: string): Promise<ResultadoMenu>;
}
