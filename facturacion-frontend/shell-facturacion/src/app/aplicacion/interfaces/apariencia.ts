/** Cómo se ve la aplicación para una empresa. */
export interface Apariencia {
  /** Código del color principal (p. ej. `VERDE`); null = el de la plataforma. */
  readonly claseColor: string | null;
  /** Logo como URL de datos; null = la empresa no tiene. */
  readonly logo: string | null;
}
