import type { DatosBodega } from '../../dominio/bodega/interfaces/datos-bodega';

export interface EscrituraBodegas {
  crear(datos: DatosBodega): Promise<void>;
  actualizar(id: string, datos: DatosBodega): Promise<void>;
}
