import { Component, computed, input, output } from '@angular/core';
import { PREFIJO_BOTON, armarIdentificador, generarSufijo } from '../identificador/identificador';

export type VarianteBoton = 'primario' | 'secundario' | 'peligro';

/**
 * Botón común: siempre lleva `id` (el que se indique o uno generado) y `aria-label` (su `etiqueta`, que es también el
 * texto accesible cuando el contenido es solo un icono). El texto visible se proyecta dentro del componente.
 */
@Component({
  selector: 'ui-boton',
  templateUrl: './boton.html',
})
export class Boton {
  readonly etiqueta = input.required<string>();
  /** Parte propia del `id` del `<button>`: el componente le antepone `btn-`; si no se indica se genera uno único. */
  readonly identificador = input<string>();
  readonly tipo = input<'button' | 'submit'>('button');
  readonly variante = input<VarianteBoton>('primario');
  readonly deshabilitado = input(false);
  readonly pulsado = output<void>();

  private readonly generado = generarSufijo(PREFIJO_BOTON);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_BOTON, this.identificador(), this.generado));
}
