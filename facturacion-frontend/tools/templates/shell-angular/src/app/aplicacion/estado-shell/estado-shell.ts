import { Injectable, inject, signal } from '@angular/core';
import type { GrupoMenu } from '../../dominio/menu/interfaces/grupo-menu';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import { FUENTE_MENU } from '../puertos';
import { ServicioSesion } from '../servicio-sesion/servicio-sesion';

// Estado compartido del shell (signals): sesión y módulos permitidos.
@Injectable({ providedIn: 'root' })
export class EstadoShell {
  private readonly servicioSesion = inject(ServicioSesion);
  private readonly fuenteMenu = inject(FUENTE_MENU);

  /** undefined = comprobando la sesión · null = sin sesión (login) · Sesion = dentro */
  readonly sesion = signal<Sesion | null | undefined>(undefined);
  readonly grupos = signal<GrupoMenu[] | null>(null);
  readonly errorMenu = signal<string | undefined>(undefined);

  async restaurar(): Promise<void> {
    this.sesion.set(await this.servicioSesion.restaurarSesion());
  }

  async iniciarSesion(usuario: string, clave: string): Promise<void> {
    this.sesion.set(await this.servicioSesion.iniciarSesion(usuario, clave));
  }

  cerrarSesion(): void {
    this.servicioSesion.cerrarSesion();
    this.grupos.set(null);
    this.errorMenu.set(undefined);
    this.sesion.set(null);
  }

  /** Menú = módulos permitidos + submenú de cada micro. Si falla, deja el error para mostrarlo. */
  async cargarGrupos(sesion: Sesion): Promise<GrupoMenu[]> {
    try {
      const grupos = await this.fuenteMenu.cargarGrupos(sesion.permisos);
      this.grupos.set(grupos);
      return grupos;
    } catch (error) {
      this.errorMenu.set(error instanceof Error ? error.message : String(error));
      return [];
    }
  }
}
