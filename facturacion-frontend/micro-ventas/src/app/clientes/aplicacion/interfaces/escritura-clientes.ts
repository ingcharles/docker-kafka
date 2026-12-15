import type { DatosCliente } from '../../dominio/cliente/interfaces/datos-cliente';

export interface EscrituraClientes {
  crear(datos: DatosCliente): Promise<void>;
  /** La identificación no cambia: la API recibe el resto de los datos. */
  actualizar(id: string, datos: DatosCliente): Promise<void>;
  cambiarEstado(id: string, activo: boolean): Promise<void>;
}
