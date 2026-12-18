/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  /** RUC de la empresa que el usuario eligió en el shell, o null si no hay (o el micro corre solo). */
  obtenerEmpresaActiva(): Promise<string | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
  /** Avisa al shell que cambió el nombre del usuario, para que la barra superior lo muestre. */
  avisarPerfilActualizado(nombre: string): void;
}
