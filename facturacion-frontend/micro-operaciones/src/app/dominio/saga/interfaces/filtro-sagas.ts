/** Filtros del listado de sagas; los aplica la API. `desde` y `hasta` son fechas yyyy-MM-dd. */
export interface FiltroSagas {
  readonly state?: string;
  readonly desde?: string;
  readonly hasta?: string;
  readonly claveAcceso?: string;
}
