import type { GrupoMenu } from '../../dominio/menu/interfaces/grupo-menu';

export interface FuenteMenu {
  cargarGrupos(permisos: readonly string[]): Promise<GrupoMenu[]>;
}
