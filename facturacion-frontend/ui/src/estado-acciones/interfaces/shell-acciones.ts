/** Lo que el estado de las acciones necesita del shell: los permisos del usuario y las migas. */
export interface ShellAcciones {
  obtenerPermisos(): Promise<readonly string[] | null>;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}
