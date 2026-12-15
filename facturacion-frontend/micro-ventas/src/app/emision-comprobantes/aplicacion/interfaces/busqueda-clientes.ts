import type { Cliente } from '../../dominio/cliente/interfaces/cliente';

/** Clientes activos de la empresa que coinciden con un texto (identificación o razón social). */
export interface BusquedaClientes {
  buscar(texto: string): Promise<readonly Cliente[]>;
}
