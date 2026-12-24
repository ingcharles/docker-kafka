/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
  /** El color de la empresa cambió: el shell lo vuelve a aplicar. */
  avisarAparienciaCambiada(): void;
}
