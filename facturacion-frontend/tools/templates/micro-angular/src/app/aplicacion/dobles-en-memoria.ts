// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato.
import { crearErrorApi } from '@__PROJECT__/comun';
import type { Registro } from '../dominio/registro/interfaces/registro';
import type { RepositorioRegistros } from './interfaces/repositorio-registros';
import type { Shell } from './interfaces/shell';

export class RepositorioRegistrosEnMemoria implements RepositorioRegistros {
  private siguienteId = 1;
  constructor(
    private readonly registros: Registro[] = [],
    private readonly fallo?: { estado: number; cuerpo: unknown },
  ) {}
  async listar(): Promise<Registro[]> {
    this.fallarSiCorresponde();
    return [...this.registros];
  }
  async crear(nombre: string): Promise<Registro> {
    this.fallarSiCorresponde();
    const registro = { id: String(this.siguienteId++), nombre };
    this.registros.push(registro);
    return registro;
  }
  private fallarSiCorresponde(): void {
    if (this.fallo) {
      throw crearErrorApi(this.fallo.estado, this.fallo.cuerpo);
    }
  }
}

export class ShellEnMemoria implements Shell {
  readonly navegaciones: string[] = [];
  readonly migas: (readonly { label: string }[])[] = [];
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(ruta: string): void {
    this.navegaciones.push(ruta);
  }
  ponerMigas(migas: readonly { label: string }[]): void {
    this.migas.push(migas);
  }
}
