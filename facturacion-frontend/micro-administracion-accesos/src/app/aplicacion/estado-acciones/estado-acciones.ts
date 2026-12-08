import { inject, signal } from '@angular/core';
import { obtenerMensajeDeError, puede } from '@facturacion-frontend/comun';
import { SHELL } from '../puertos';

const PERMISO_ESCRITURA = 'administracion-accesos:write';

/**
 * Estado común de las acciones de escritura de una pantalla: si hay una en curso, el aviso de éxito y el error. Las
 * fachadas lo extienden y envuelven cada acción en `ejecutar`.
 */
export abstract class EstadoAcciones {
  protected readonly shell = inject(SHELL);

  readonly puedeEscribir = signal(false);
  readonly ocupado = signal(false);
  readonly aviso = signal<string | undefined>(undefined);
  readonly errorAccion = signal<string | undefined>(undefined);

  async cargarPermisos(): Promise<void> {
    const permisos = await this.shell.obtenerPermisos();
    this.puedeEscribir.set(permisos !== null && puede(permisos, PERMISO_ESCRITURA));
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
