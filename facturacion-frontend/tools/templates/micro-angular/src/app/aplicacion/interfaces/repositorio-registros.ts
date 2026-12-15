import type { Registro } from '../../dominio/registro/interfaces/registro';

export interface RepositorioRegistros {
  listar(): Promise<Registro[]>;
  crear(nombre: string): Promise<Registro>;
}
