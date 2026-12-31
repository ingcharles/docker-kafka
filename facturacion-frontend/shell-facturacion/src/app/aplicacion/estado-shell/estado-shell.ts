import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import type { OpcionMenu } from '../../dominio/menu/interfaces/opcion-menu';
import { estaVigente, unirEmpresas } from '../../dominio/sesion/sesion';
import type { DesafioAcceso } from '../../dominio/sesion/interfaces/desafio-acceso';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import type { TokenEmpresa } from '../../dominio/sesion/interfaces/token-empresa';
import type { Apariencia } from '../interfaces/apariencia';
import { CONFIGURACION_SHELL, FUENTE_APARIENCIA, FUENTE_MENU, FUENTE_TOKEN_EMPRESA } from '../puertos';
import { ServicioSesion } from '../servicio-sesion/servicio-sesion';

// Estado compartido del shell (signals): sesión y módulos permitidos.
@Injectable({ providedIn: 'root' })
export class EstadoShell {
  private readonly servicioSesion = inject(ServicioSesion);
  private readonly fuenteMenu = inject(FUENTE_MENU);
  private readonly fuenteTokenEmpresa = inject(FUENTE_TOKEN_EMPRESA);
  private readonly fuenteApariencia = inject(FUENTE_APARIENCIA);
  private readonly configuracion = inject(CONFIGURACION_SHELL);
  private tokenEmpresa: TokenEmpresa | null = null;
  /** Petición del token en curso, con la empresa para la que se pidió: otra empresa no la reutiliza. */
  private pendiente: { readonly ruc: string; readonly token: Promise<TokenEmpresa> } | null = null;

  /** undefined = comprobando la sesión · null = sin sesión (login) · Sesion = dentro */
  readonly sesion = signal<Sesion | null | undefined>(undefined);
  readonly menu = signal<OpcionMenu[] | null>(null);
  readonly errorMenu = signal<string | undefined>(undefined);
  /** Empresa con la que se calcula el menú; por defecto, la primera del usuario. */
  readonly rucActivo = signal<string | undefined>(undefined);
  readonly cargandoEmpresas = signal(false);
  readonly errorEmpresas = signal<string | undefined>(undefined);

  /** Código del color principal de la empresa activa; null = el de la plataforma. */
  readonly claseColor = signal<string | null>(null);
  /** Logo de la empresa activa como URL de datos; null = no tiene. */
  readonly logoEmpresa = signal<string | null>(null);

  async restaurar(): Promise<void> {
    this.sesion.set(await this.servicioSesion.restaurarSesion());
  }

  /** Devuelve el desafío si la cuenta usa segundo factor; si no, ya queda dentro y devuelve null. */
  async iniciarSesion(usuario: string, clave: string): Promise<DesafioAcceso | null> {
    const resultado = await this.servicioSesion.iniciarSesion(usuario, clave);
    if ('desafio' in resultado) {
      return resultado;
    }
    this.sesion.set(resultado);
    return null;
  }

  /** Entra con el token que dio el segundo factor. */
  async abrirSesion(token: string): Promise<void> {
    this.sesion.set(await this.servicioSesion.abrirSesion(token));
  }

  /** Trae la siguiente página de empresas (el selector la pide al llegar al final). */
  async cargarMasEmpresas(): Promise<void> {
    const sesion = this.sesion();
    if (!sesion?.hayMasEmpresas || this.cargandoEmpresas()) {
      return;
    }
    const cargadas = sesion.paginasEmpresas ?? 1;
    this.cargandoEmpresas.set(true);
    this.errorEmpresas.set(undefined);
    try {
      const { empresas, hayMas } = await this.servicioSesion.listarEmpresas(cargadas);
      // Si mientras llegaba se cerró o cambió la sesión, la página ya no es de nadie.
      this.sesion.update((actual) =>
        actual?.token === sesion.token ? { ...actual, empresas: unirEmpresas(actual.empresas ?? [], empresas), paginasEmpresas: cargadas + 1, hayMasEmpresas: hayMas } : actual,
      );
    } catch (error) {
      this.errorEmpresas.set(obtenerMensajeDeError(error));
    } finally {
      this.cargandoEmpresas.set(false);
    }
  }

  /** La empresa puede no estar en la primera página: se piden las siguientes hasta tenerla (y con ella, su nombre). */
  private async cargarHastaEmpresa(ruc: string): Promise<void> {
    while (this.sesion()?.hayMasEmpresas && !this.sesion()?.empresas?.some((empresa) => empresa.ruc === ruc)) {
      await this.cargarMasEmpresas();
      if (this.errorEmpresas()) {
        return;
      }
    }
  }

  /** El usuario dio de alta una empresa: se vuelve a leer su perfil (sus empresas) y esa empresa queda activa. */
  async recargarEmpresas(ruc: string): Promise<void> {
    const sesion = await this.servicioSesion.restaurarSesion();
    if (sesion) {
      this.sesion.set(sesion);
      await this.cargarHastaEmpresa(ruc);
      await this.elegirEmpresa(ruc);
    }
  }

  /** El micro de la cuenta cambió el nombre del usuario: la barra superior debe mostrar el nuevo. */
  actualizarNombreUsuario(nombre: string): void {
    this.sesion.update((actual) => (actual ? { ...actual, usuario: { ...actual.usuario, nombre } } : actual));
  }

  cerrarSesion(): void {
    this.servicioSesion.cerrarSesion();
    this.menu.set(null);
    this.errorMenu.set(undefined);
    this.rucActivo.set(undefined);
    this.tokenEmpresa = null;
    this.claseColor.set(null);
    this.logoEmpresa.set(null);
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
    if (this.pendiente?.ruc !== ruc) {
      this.pendiente = { ruc, token: this.fuenteTokenEmpresa.obtener(ruc, sesion.token) };
    }
    const pedido = this.pendiente;
    let token: TokenEmpresa;
    try {
      token = await pedido.token;
    } finally {
      // Salga bien o mal, el pedido ya no está en curso (solo se quita si nadie lo reemplazó por el de otra empresa).
      if (this.pendiente === pedido) {
        this.pendiente = null;
      }
    }
    // Si mientras tanto se cambió de empresa o se cerró la sesión, este token ya no es el de la activa: se pide el de la actual.
    if (this.rucActivo() !== ruc || !this.sesion()) {
      return this.obtenerCredencialEmpresa();
    }
    this.tokenEmpresa = token;
    return { ruc, token: token.token };
  }

  /** Color y logo son solo apariencia: si no se pueden leer, quedan los de la plataforma sin molestar al usuario. */
  async cargarApariencia(): Promise<void> {
    if (!this.configuracion.rutaApariencia) {
      return;
    }
    const ruc = this.rucActivo();
    let apariencia: Apariencia | null = null;
    try {
      const credencial = await this.obtenerCredencialEmpresa();
      apariencia = credencial ? await this.fuenteApariencia.obtener(credencial.ruc, credencial.token) : null;
    } catch {
      apariencia = null;
    }
    // Si entretanto se cambió de empresa o se cerró la sesión, esta respuesta ya no vale.
    if (this.sesion() && this.rucActivo() === ruc) {
      this.claseColor.set(apariencia?.claseColor ?? null);
      this.logoEmpresa.set(apariencia?.logo ?? null);
    }
  }

  /** Cambia la empresa activa y vuelve a calcular el menú y los permisos con su rol allí. */
  async elegirEmpresa(ruc: string): Promise<void> {
    const sesion = this.sesion();
    if (sesion) {
      this.rucActivo.set(ruc);
      this.tokenEmpresa = null;
      // El logo identifica a la empresa: no puede quedar el de la anterior mientras llega el nuevo.
      this.logoEmpresa.set(null);
      await this.cargarMenu(sesion);
    }
  }

  /** Menú = árbol de carpetas y pantallas permitidas (con sus iconos). Si falla, deja el error para mostrarlo. */
  async cargarMenu(sesion: Sesion): Promise<OpcionMenu[]> {
    try {
      const ruc = this.rucActivo() ?? sesion.empresas?.[0]?.ruc;
      this.rucActivo.set(ruc);
      void this.cargarApariencia();
      const { menu, permisos } = await this.fuenteMenu.cargarMenu(sesion.permisos, ruc);
      this.errorMenu.set(undefined);
      this.menu.set(menu);
      if (permisos) {
        this.sesion.update((actual) => (actual ? { ...actual, permisos } : actual));
      }
      return menu;
    } catch (error) {
      this.errorMenu.set(error instanceof Error ? error.message : String(error));
      return [];
    }
  }
}
