import type { DatosCategoria } from '../../dominio/categoria/interfaces/datos-categoria';

export interface EscrituraCategorias {
  crear(datos: DatosCategoria): Promise<void>;
  actualizar(id: string, datos: DatosCategoria): Promise<void>;
}
