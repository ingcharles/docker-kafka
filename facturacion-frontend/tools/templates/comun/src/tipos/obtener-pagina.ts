import type { ConsultaPagina } from '../interfaces/consulta-pagina';
import type { Pagina } from '../interfaces/pagina';

export type ObtenerPagina<T> = (consulta: ConsultaPagina) => Promise<Pagina<T>>;
