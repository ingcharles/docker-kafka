import { Injectable, inject, signal } from '@angular/core';
import type { GrupoMenu } from '../../dominio/menu/menu';
import { estaVigente, type Sesion, type TokenEmpresa } from '../../dominio/sesion/sesion';
import { FUENTE_MENU, FUENTE_TOKEN_EMPRESA } from '../puertos';
import { ServicioSesion } from '../servicio-sesion/servicio-sesion';

// Estado compartido del shell (signals): sesión y módulos permitidos.
@Injectable({ providedIn: 'root' })
export class EstadoShell {
  private readonly servicioSesion = inject(ServicioSesion);
  private readonly fuenteMenu = inject(FUENTE_MENU);
  private readonly fuenteTokenEmpresa = inject(FUENTE_TOKEN_EMPRESA);
  private tokenEmpresa: TokenEmpresa | null = null;
  private pendiente: Promise<TokenEmpresa> | null = null;

  /** undefined = comprobando la sesión · null = sin sesión (login) · Sesion = dentro */
  readonly sesion = signal<Sesion | null | undefined>(undefined);
  readonly grupos = signal<GrupoMenu[] | null>(null);
  readonly errorMenu = signal<string | undefined>(undefined);
  /** Empresa con la que se calcula el menú; por defecto, la primera de la persona. */
  readonly rucActivo = signal<string | undefined>(undefined);

  async restaurar(): Promise<void> {
    this.sesion.set(await this.servicioSesion.restaurarSesion());
  }

  async iniciarSesion(usuario: string, clave: string): Promise<void> {
    this.sesion.set(await this.servicioSesion.iniciarSesion(usuario, clave));
  }

  /** El micro de la cuenta cambió el nombre de la persona: la barra superior debe mostrar el nuevo. */
  actualizarNombreUsuario(nombre: string): void {
    this.sesion.update((actual) => (actual ? { ...actual, usuario: { ...actual.usuario, nombre } } : actual));
  }

  cerrarSesion(): void {
    this.servicioSesion.cerrarSesion();
    this.grupos.set(null);
    this.errorMenu.set(undefined);
    this.rucActivo.set(undefined);
    this.tokenEmpresa = null;
    this.pendiente = null;
    this.sesion.set(null);
  }

  /**
   * Empresa activa y el token con el que se opera. Se guarda en memoria y se renueva antes de que venza; varias peticiones
   * a la vez comparten una sola llamada a la API. Sin empresa o sin sesión devuelve null.
   */
  async obtenerCredencialEmpresa(): Promise<{ ruc: string; token: string } | null> {
    const sesion = this.sesion();
    const ruc = this.rucActivo();
    if (!sesion || !ruc) {
      return null;
    }
    if (this.tokenEmpresa && estaVigente(this.tokenEmpresa, ruc)) {
      return { ruc, token: this.tokenEmpresa.token };
    }
    this.pendiente ??= this.fuenteTokenEmpresa.obtener(ruc, sesion.token).finally(() => {
      this.pendiente = null;
    });
    this.tokenEmpresa = await this.pendiente;
    return { ruc, token: this.tokenEmpresa.token };
  }

  /** Cambia la empresa activa y vuelve a calcular el menú y los permisos con su rol allí. */
  async elegirEmpresa(ruc: string): Promise<void> {
    const sesion = this.sesion();
    if (sesion) {
      this.rucActivo.set(ruc);
      this.tokenEmpresa = null;
      await this.cargarGrupos(sesion);
    }
  }

  /** Menú = módulos permitidos (con sus iconos) + submenú. Si falla, deja el error para mostrarlo. */
  async cargarGrupos(sesion: Sesion): Promise<GrupoMenu[]> {
    try {
      const ruc = this.rucActivo() ?? sesion.empresas?.[0]?.ruc;
      this.rucActivo.set(ruc);
      const { grupos, permisos } = await this.fuenteMenu.cargarGrupos(sesion.permisos, ruc);
      this.errorMenu.set(undefined);
      this.grupos.set(grupos);
      if (permisos) {
        this.sesion.update((actual) => (actual ? { ...actual, permisos } : actual));
      }
      return grupos;
    } catch (error) {
      this.errorMenu.set(error instanceof Error ? error.message : String(error));
      return [];
    }
  }
}
