import type { Tablero } from '../../dominio/tablero/interfaces/tablero';
import type { Agrupacion } from '../../dominio/reporte/tipos/agrupacion';

/** Lee de la API lo que muestra el tablero de la empresa activa. */
export interface LecturaTablero {
  obtener(desde: string, hasta: string, agrupar: Agrupacion): Promise<Tablero>;
}
