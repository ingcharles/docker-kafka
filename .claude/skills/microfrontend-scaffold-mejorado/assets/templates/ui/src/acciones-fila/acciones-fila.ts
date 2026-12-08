import { Component, ElementRef, HostListener, computed, inject, input, signal } from '@angular/core';
import { generarSufijo } from '../identificador/identificador';
import { Icono } from '../icono/icono';
import type { AccionTabla } from './accion';
import { repartirAcciones } from './reparto';

const SEPARACION_MENU_PX = 4;

/**
 * Acciones de una fila: botones de solo icono con el texto como tooltip. Con dos o menos se ven todas; con más, la
 * primera queda a la vista y las demás se despliegan en un menú que abre el botón de tres puntos. El menú se cierra
 * con Escape, al pulsar fuera, al elegir una acción y al cambiar el tamaño de la ventana.
 */
@Component({
  selector: 'ui-acciones-fila',
  imports: [Icono],
  templateUrl: './acciones-fila.html',
})
export class AccionesFila<T> {
  readonly fila = input.required<T>();
  readonly acciones = input.required<readonly AccionTabla<T>[]>();
  /** Parte propia de los `id` de los botones (`btn-…`) y del menú (`acf-…`); si no se indica se genera uno único. */
  readonly identificador = input<string>();

  private readonly generado = generarSufijo('acf');
  protected readonly base = computed(() => this.identificador() ?? this.generado);
  protected readonly abierto = signal(false);
  protected readonly posicion = signal({ arriba: 0, derecha: 0 });
  private readonly anfitrion = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly reparto = computed(() => {
    const fila = this.fila();
    return repartirAcciones(this.acciones().filter((accion) => !accion.visible || accion.visible(fila)));
  });

  protected alternarMenu(evento: Event): void {
    if (this.abierto()) {
      this.cerrar();
      return;
    }
    const boton = (evento.currentTarget as HTMLElement).getBoundingClientRect();
    this.posicion.set({ arriba: boton.bottom + SEPARACION_MENU_PX, derecha: window.innerWidth - boton.right });
    this.abierto.set(true);
  }

  protected ejecutar(accion: AccionTabla<T>): void {
    this.cerrar();
    accion.ejecutar(this.fila());
  }

  @HostListener('document:click', ['$event'])
  protected cerrarAlPulsarFuera(evento: Event): void {
    if (this.abierto() && !evento.composedPath().includes(this.anfitrion.nativeElement)) {
      this.cerrar();
    }
  }

  @HostListener('keydown.escape')
  @HostListener('window:resize')
  protected cerrar(): void {
    this.abierto.set(false);
  }
}
