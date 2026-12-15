export interface OpcionesRecorrido {
  sort?: string;
  /** Se llama después de bajar cada página con lo acumulado y el total. */
  alProgresar?: (descargados: number, total: number) => void;
  senal?: AbortSignal;
}
