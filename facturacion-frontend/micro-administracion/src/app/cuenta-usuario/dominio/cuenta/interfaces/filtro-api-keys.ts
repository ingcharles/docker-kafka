/** Filtros del listado de api-keys (los vacíos no se envían a la API). */
export interface FiltroApiKeys {
  q?: string;
  ruc?: string;
  revocada?: boolean;
}
