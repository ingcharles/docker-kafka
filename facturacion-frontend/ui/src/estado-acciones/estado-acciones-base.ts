import { signal } from '@angular/core';
import { obtenerMensajeDeError, puede } from '@facturacion-frontend/comun';
import type { ShellAcciones } from './interfaces/shell-acciones';

/**
 * Estado común de las acciones de escritura de una pantalla: si hay una en curso, el aviso de éxito y el error. Cada
 * módulo la extiende con su shell y su permiso de escritura, y sus fachadas envuelven cada acción en `ejecutar`.
 */
export abstract class EstadoAccionesBase<TShell extends ShellAcciones> {
  readonly puedeEscribir = signal(false);
  readonly ocupado = signal(false);
  readonly aviso = signal<string | undefined>(undefined);
  readonly errorAccion = signal<string | undefined>(undefined);

  protected constructor(
    protected readonly shell: TShell,
    private readonly permisoEscritura: string,
  ) {}

  async cargarPermisos(): Promise<void> {
    const permisos = await this.shell.obtenerPermisos();
    this.puedeEscribir.set(permisos !== null && puede(permisos, this.permisoEscritura));
  }

  limpiarMensajes(): void {
    this.aviso.set(undefined);
    this.errorAccion.set(undefined);
  }

  mostrarMigas(etiqueta: string | null): void {
    this.shell.ponerMigas(etiqueta ? [{ label: etiqueta }] : []);
  }

  protected async ejecutar(avisoExito: string, accion: () => Promise<void>): Promise<boolean> {
    this.ocupado.set(true);
    this.limpiarMensajes();
    try {
      await accion();
      this.aviso.set(avisoExito);
      return true;
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }

  protected fallar(errores: readonly string[]): false {
    this.errorAccion.set(errores.join(' '));
    return false;
  }
}
