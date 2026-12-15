import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { CONFIGURACION_SHELL } from '../../aplicacion/puertos';
import { ServicioSesion } from '../../aplicacion/servicio-sesion/servicio-sesion';
import { obtenerRutaInicial } from '../../dominio/menu/menu';
import { obtenerInicial } from '../../dominio/sesion/sesion';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import { iniciarPuente } from '../../infraestructura/puente-micros/puente-micros';
import { alternarTema, obtenerTemaActual } from '../../infraestructura/tema/tema';
import type { Tema } from '../../infraestructura/tema/tipos/tema';
import { MigasPan } from '../migas-pan/migas-pan';

// Marco de la aplicación: barra superior, menú lateral (deslizable en móvil) y el contenido del micro.
@Component({
  selector: 'app-marco',
  imports: [MigasPan, RouterLink, RouterLinkActive, RouterOutlet],
  host: { '(document:keydown.escape)': 'menuAbierto.set(false)' },
  templateUrl: './marco.html',
})
export class Marco {
  protected readonly estado = inject(EstadoShell);
  private readonly servicioSesion = inject(ServicioSesion);
  private readonly configuracion = inject(CONFIGURACION_SHELL);
  private readonly router = inject(Router);
  protected readonly sesion = this.estado.sesion() as Sesion;
  protected readonly inicial = obtenerInicial(this.sesion.usuario);
  protected readonly menuAbierto = signal(false);
  protected readonly expandidos = signal<ReadonlySet<string>>(new Set());
  protected readonly tema = signal<Tema>(obtenerTemaActual());
  protected readonly microActual = signal(this.obtenerMicro(this.router.url));

  constructor() {
    if (this.microActual()) {
      this.expandir(this.microActual());
    }
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const micro = this.obtenerMicro(this.router.url);
      this.microActual.set(micro);
      if (micro) {
        this.expandir(micro);
      }
    });

    const detenerPuente = iniciarPuente({
      obtenerToken: () => this.servicioSesion.obtenerToken(),
      obtenerPermisos: () => this.sesion.permisos,
      navegar: (micro, ruta) => void this.router.navigateByUrl(`/${micro}${ruta ? `/${ruta}` : ''}`),
      cerrarSesion: () => this.estado.cerrarSesion(),
    });
    const detenerVigilancia = this.servicioSesion.vigilarVencimiento(() => this.estado.cerrarSesion());
    inject(DestroyRef).onDestroy(() => {
      detenerPuente();
      detenerVigilancia();
    });

    void this.estado.cargarGrupos(this.sesion).then((grupos) => {
      const primero = grupos[0];
      if (this.router.url === '/' && primero && this.configuracion.pantallaInicial === 'primera') {
        void this.router.navigateByUrl(obtenerRutaInicial(primero), { replaceUrl: true });
      }
    });
  }

  protected cambiarTema(): void {
    this.tema.set(alternarTema());
  }

  protected estaExpandido(nombre: string): boolean {
    return this.expandidos().has(nombre);
  }

  protected alternarGrupo(nombre: string): void {
    this.expandidos.update((actuales) => {
      const siguientes = new Set(actuales);
      if (!siguientes.delete(nombre)) {
        siguientes.add(nombre);
      }
      return siguientes;
    });
  }

  private expandir(nombre: string): void {
    this.expandidos.update((actuales) => (actuales.has(nombre) ? actuales : new Set(actuales).add(nombre)));
  }

  private obtenerMicro(url: string): string {
    return url.split(/[?#]/)[0].split('/')[1] ?? '';
  }
}
