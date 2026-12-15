import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';

/** Pide una página a la API: el servidor corta, ordena y filtra en la base de datos. */
export type CargarPagina<T, F> = (consulta: ConsultaPagina, filtros: F) => Promise<Pagina<T>>;
