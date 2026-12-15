/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  /** Abre una pantalla de otro micro (p. ej. el detalle en consulta-comprobantes). */
  abrirEnModulo(modulo: string, ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}
