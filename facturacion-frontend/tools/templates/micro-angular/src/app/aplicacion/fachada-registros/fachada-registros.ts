import { Injectable, computed, inject, signal } from '@angular/core';
import { obtenerMensajeDeError, puede } from '@__PROJECT__/comun';
import { ordenarPorNombre, validarNombre } from '../../dominio/registro/registro';
import type { Registro } from '../../dominio/registro/interfaces/registro';
import { REPOSITORIO_REGISTROS, SHELL } from '../puertos';

const PERMISO_ESCRITURA = '__NAME__:write';

// Fachada (caso de uso) de las pantallas de registros: estado con signals y orquestación.
// No conoce HTTP ni el DOM: depende de los puertos.
@Injectable()
export class FachadaRegistros {
  private readonly repositorio = inject(REPOSITORIO_REGISTROS);
  private readonly shell = inject(SHELL);
  private readonly registros = signal<Registro[]>([]);
  private readonly permisos = signal<readonly string[] | null>(null);

  readonly cargando = signal(false);
  readonly error = signal<string | undefined>(undefined);
  readonly ordenados = computed(() => ordenarPorNombre(this.registros()));
  /** Sin shell (modo solo) se muestra todo: la API decide igual. */
  readonly puedeEscribir = computed(() => {
    const permisos = this.permisos();
    return permisos === null || puede(permisos, PERMISO_ESCRITURA);
  });

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.error.set(undefined);
    try {
      const [registros, permisos] = await Promise.all([this.repositorio.listar(), this.shell.obtenerPermisos()]);
      this.registros.set(registros);
      this.permisos.set(permisos);
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  /** Devuelve el registro creado, o `null` si no pasó la validación o la API lo rechazó (el motivo queda en `error`). */
  async crear(nombre: string): Promise<Registro | null> {
    const problema = validarNombre(nombre);
    if (problema) {
      this.error.set(problema);
      return null;
    }
    this.cargando.set(true);
    this.error.set(undefined);
    try {
      const creado = await this.repositorio.crear(nombre.trim());
      this.registros.update((actuales) => [...actuales, creado]);
      this.shell.navegar('listado');
      return creado;
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
      return null;
    } finally {
      this.cargando.set(false);
    }
  }

  abrirNuevo(): void {
    this.shell.navegar('nuevo');
  }

  volverAlListado(): void {
    this.error.set(undefined);
    this.shell.navegar('listado');
  }

  mostrarMigas(etiqueta: string | null): void {
    this.shell.ponerMigas(etiqueta ? [{ label: etiqueta }] : []);
  }
}
