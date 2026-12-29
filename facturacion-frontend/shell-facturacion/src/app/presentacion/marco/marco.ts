import { Component, DestroyRef, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { Alerta, emitir, EVENTO_EMPRESA_CAMBIADA, Icono, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { filter } from 'rxjs';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { CONFIGURACION_SHELL } from '../../aplicacion/puertos';
import { ServicioSesion } from '../../aplicacion/servicio-sesion/servicio-sesion';
import { buscarUbicacion, obtenerRutaInicial } from '../../dominio/menu/menu';
import { normalizarNombreUsuario, obtenerInicial } from '../../dominio/sesion/sesion';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import { iniciarPuente } from '../../infraestructura/puente-micros/puente-micros';
import { alternarTema, obtenerTemaActual } from '../../infraestructura/tema/tema';
import { alternarTamano, describirTamano, obtenerSiguienteTamano, obtenerTamanoActual } from '../../infraestructura/tamano/tamano';
import type { TamanoTexto } from '../../infraestructura/tamano/tipos/tamano-texto';
import type { Tema } from '../../infraestructura/tema/tipos/tema';
import { MigasPan } from '../migas-pan/migas-pan';
import { NodoMenu } from '../nodo-menu/nodo-menu';

const RUTA_PERFIL = '/cuenta-usuario/perfil';

// Marco de la aplicación: barra superior, menú lateral (deslizable en móvil) y el contenido del micro.
@Component({
  selector: 'app-marco',
  imports: [Alerta, Icono, MigasPan, NodoMenu, ReactiveFormsModule, RouterLink, RouterLinkActive, RouterOutlet, Selector],
  host: { '(document:keydown.escape)': 'menuAbierto.set(false)' },
  templateUrl: './marco.html',
})
export class Marco {
  protected readonly estado = inject(EstadoShell);
  protected readonly rutaPerfil = RUTA_PERFIL;
  private readonly servicioSesion = inject(ServicioSesion);
  private readonly configuracion = inject(CONFIGURACION_SHELL);
  private readonly router = inject(Router);
  protected readonly sesion = this.estado.sesion() as Sesion;
  /** Sigue a la sesión del estado: cambia si el micro de la cuenta actualiza el nombre. */
  protected readonly usuario = computed(() => (this.estado.sesion() as Sesion | null)?.usuario ?? this.sesion.usuario);
  protected readonly inicial = computed(() => obtenerInicial(this.usuario()));
  /** Empresas del usuario; con ellas elige la activa, que define el menú y los permisos. */
  protected readonly opcionesEmpresa = computed<readonly OpcionSelector[]>(() =>
    ((this.estado.sesion() as Sesion | null)?.empresas ?? []).map((empresa) => ({ valor: empresa.ruc, texto: empresa.razonSocial ? `${empresa.razonSocial} (${empresa.ruc})` : empresa.ruc })),
  );
  protected readonly empresaActiva = new FormControl('', { nonNullable: true });
  protected readonly menuAbierto = signal(false);
  protected readonly expandidos = signal<ReadonlySet<string>>(new Set());
  protected readonly tema = signal<Tema>(obtenerTemaActual());
  protected readonly tamano = signal<TamanoTexto>(obtenerTamanoActual());
  protected readonly etiquetaTamano = computed(
    () => `${describirTamano(this.tamano())}. Cambiar a ${describirTamano(obtenerSiguienteTamano(this.tamano())).toLowerCase()}`,
  );
  protected readonly microActual = signal(this.obtenerMicro(this.router.url));
  /** Ruta de la pantalla abierta sin el módulo, para saber en qué grupo del menú está. */
  private readonly rutaActual = signal(this.obtenerRuta(this.router.url));

  constructor() {
    effect(() => this.empresaActiva.setValue(this.estado.rucActivo() ?? '', { emitEvent: false }));
    this.empresaActiva.valueChanges.pipe(takeUntilDestroyed()).subscribe((ruc) => void this.estado.elegirEmpresa(ruc).then(() => emitir(EVENTO_EMPRESA_CAMBIADA, { ruc })));
    effect(() => this.expandirGrupoActual());
    this.router.events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed()).subscribe(() => {
      const micro = this.obtenerMicro(this.router.url);
      this.microActual.set(micro);
      this.rutaActual.set(this.obtenerRuta(this.router.url));
    });

    const detenerPuente = iniciarPuente({
      obtenerToken: () => this.servicioSesion.obtenerToken(),
      obtenerEmpresa: () => this.estado.obtenerCredencialEmpresa(),
      obtenerPermisos: () => (this.estado.sesion() as Sesion | null)?.permisos ?? this.sesion.permisos,
      navegar: (micro, ruta) => void this.router.navigateByUrl(`/${micro}${ruta ? `/${ruta}` : ''}`),
      cerrarSesion: () => this.estado.cerrarSesion(),
      actualizarApariencia: () => void this.estado.cargarApariencia(),
      recargarEmpresas: (ruc) => {
        if (typeof ruc === 'string') {
          void this.estado.recargarEmpresas(ruc).then(() => emitir(EVENTO_EMPRESA_CAMBIADA, { ruc }));
        }
      },
      actualizarNombreUsuario: (nombre) => {
        const normalizado = normalizarNombreUsuario(nombre);
        if (normalizado) {
          this.estado.actualizarNombreUsuario(normalizado);
        }
      },
    });
    const detenerVigilancia = this.servicioSesion.vigilarVencimiento(() => this.estado.cerrarSesion());
    inject(DestroyRef).onDestroy(() => {
      detenerPuente();
      detenerVigilancia();
    });

    void this.estado.cargarMenu(this.sesion).then((menu) => {
      const primero = menu[0];
      if (this.router.url === '/' && primero && this.configuracion.pantallaInicial === 'primera') {
        void this.router.navigateByUrl(obtenerRutaInicial(primero), { replaceUrl: true });
      }
    });
  }

  protected cambiarTamano(): void {
    this.tamano.set(alternarTamano());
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

  /** Códigos de las carpetas que contienen la pantalla abierta (la de primer nivel y las de dentro). */
  protected readonly carpetasActivas = computed<ReadonlySet<string>>(() => {
    const ubicacion = buscarUbicacion(this.estado.menu() ?? [], this.microActual(), this.rutaActual());
    return new Set((ubicacion?.carpetas ?? []).map((carpeta) => carpeta.codigo));
  });

  /** Abre el grupo (y el submenú) de la pantalla en curso cuando el menú ya cargó o la URL cambió. */
  private expandirGrupoActual(): void {
    const ubicacion = buscarUbicacion(this.estado.menu() ?? [], this.microActual(), this.rutaActual());
    if (!ubicacion) {
      return;
    }
    const nombres = ubicacion.carpetas.map((carpeta) => carpeta.codigo);
    this.expandidos.update((actuales) => (nombres.every((n) => actuales.has(n)) ? actuales : new Set([...actuales, ...nombres])));
  }

  private obtenerMicro(url: string): string {
    return url.split(/[?#]/)[0].split('/')[1] ?? '';
  }

  private obtenerRuta(url: string): string {
    return url.split(/[?#]/)[0].split('/').slice(2).join('/');
  }
}
