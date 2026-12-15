export interface ConsultaPagina {
  page: number;
  limit: number;
  /** Criterios como los entiende la API: `campo,asc` o `campo,desc`, separados por `;`. */
  sort?: string;
}
