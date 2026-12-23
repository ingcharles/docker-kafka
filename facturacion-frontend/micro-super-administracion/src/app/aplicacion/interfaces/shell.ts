/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
  /** Avisa al shell que el usuario tiene una empresa nueva: la recarga y la deja como activa. */
  avisarEmpresaCreada(ruc: string): void;
}
