export interface Pagina<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
