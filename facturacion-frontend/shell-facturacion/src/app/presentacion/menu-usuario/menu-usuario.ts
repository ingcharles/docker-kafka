import { Component, ElementRef, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icono } from '@facturacion-frontend/ui';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { alternarTamano, describirTamano, obtenerSiguienteTamano, obtenerTamanoActual } from '../../infraestructura/tamano/tamano';
import type { TamanoTexto } from '../../infraestructura/tamano/tipos/tamano-texto';
import { alternarTema, obtenerTemaActual } from '../../infraestructura/tema/tema';
import type { Tema } from '../../infraestructura/tema/tipos/tema';

const NOMBRES_DE_TEMA: Readonly<Record<Tema, string>> = { light: 'Claro', dark: 'Oscuro' };
const NOMBRES_DE_TAMANO: Readonly<Record<TamanoTexto, string>> = { normal: 'Normal', mediano: 'Mediano', pequeno: 'Pequeño' };

// Perfil, tamaño de texto, tema y salida. En pantallas anchas van en línea en la barra superior; en las angostas, dentro de un
// menú que abre el avatar. Es un solo marcado: cuál de las dos formas se ve lo decide el CSS.
@Component({
  selector: 'app-menu-usuario',
  imports: [Icono, RouterLink, RouterLinkActive],
  host: {
    '(document:click)': 'cerrarSiEsFuera($event.target)',
    '(document:keydown.escape)': 'cerrarConTeclado()',
    '(focusout)': 'cerrarSiEsFuera($event.relatedTarget)',
  },
  templateUrl: './menu-usuario.html',
})
export class MenuUsuario {
  readonly nombre = input.required<string>();
  readonly inicial = input.required<string>();
  readonly rutaPerfil = input.required<string>();
  /** El usuario tocó algo de aquí: el marco cierra su menú lateral. */
  readonly usar = output();

  private readonly estado = inject(EstadoShell);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly disparador = viewChild.required<ElementRef<HTMLButtonElement>>('disparador');

  protected readonly abierto = signal(false);
  protected readonly tema = signal<Tema>(obtenerTemaActual());
  protected readonly tamano = signal<TamanoTexto>(obtenerTamanoActual());
  protected readonly nombreTema = computed(() => NOMBRES_DE_TEMA[this.tema()]);
  protected readonly nombreTamano = computed(() => NOMBRES_DE_TAMANO[this.tamano()]);
  protected readonly etiquetaTema = computed(() => (this.tema() === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'));
  protected readonly etiquetaTamano = computed(
    () => `${describirTamano(this.tamano())}. Cambiar a ${describirTamano(obtenerSiguienteTamano(this.tamano())).toLowerCase()}`,
  );

  protected alternar(): void {
    this.abierto.update((abierto) => !abierto);
    this.usar.emit();
  }

  /** Cambiar tamaño o tema deja el menú abierto, para ver el efecto. */
  protected cambiarTamano(): void {
    this.tamano.set(alternarTamano());
  }

  protected cambiarTema(): void {
    this.tema.set(alternarTema());
  }

  protected elegir(): void {
    this.abierto.set(false);
    this.usar.emit();
  }

  protected salir(): void {
    this.abierto.set(false);
    this.estado.cerrarSesion();
  }

  protected cerrarConTeclado(): void {
    if (this.abierto()) {
      this.abierto.set(false);
      this.disparador().nativeElement.focus();
    }
  }

  /** Sin destino (p. ej. al perder el foco hacia la nada) no se cierra: de eso se encarga el clic fuera. */
  protected cerrarSiEsFuera(destino: EventTarget | null): void {
    if (destino instanceof Node && !this.elemento.nativeElement.contains(destino)) {
      this.abierto.set(false);
    }
  }
}
