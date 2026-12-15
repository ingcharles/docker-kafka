import { Component, computed, input, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { PREFIJO_SELECTOR, armarIdentificador, generarSufijo } from '../identificador/identificador';
import { normalizarColumnas } from '../rejilla/columnas';
import { crearEstadoValidacion } from '../validacion/estado-validacion';
import type { OpcionSelector } from './interfaces/opcion-selector';

/**
 * Lista desplegable común con su etiqueta. Se usa con formularios reactivos como cualquier control
 * (`formControlName` o `[formControl]`); lleva `id` y `aria-label` (la etiqueta). El valor del control es el `valor`
 * de la opción elegida; `marcador` agrega una primera opción vacía (por ejemplo «Elige un permiso…»).
 */
@Component({
  selector: 'ui-selector',
  templateUrl: './selector.html',
})
export class Selector implements ControlValueAccessor {
  readonly etiqueta = input.required<string>();
  /** Columnas (1 a 12) que ocupa en un formulario en rejilla; sin valor usa el ancho por defecto del formulario. */
  readonly columnas = input<number | undefined, number | string | null | undefined>(undefined, { transform: normalizarColumnas });
  readonly opciones = input.required<readonly OpcionSelector[]>();
  readonly identificador = input<string>();
  readonly marcador = input<string>();

  protected readonly valor = signal('');
  protected readonly deshabilitado = signal(false);
  /** Estado rojo, mensaje y marca de obligatorio según los validadores del control. */
  protected readonly validacion = crearEstadoValidacion(this);
  private readonly generado = generarSufijo(PREFIJO_SELECTOR);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_SELECTOR, this.identificador(), this.generado));

  private alCambiar: (valor: string) => void = () => undefined;
  private alTocar: () => void = () => undefined;

  writeValue(valor: string | null): void {
    this.valor.set(valor ?? '');
  }

  registerOnChange(funcion: (valor: string) => void): void {
    this.alCambiar = funcion;
  }

  registerOnTouched(funcion: () => void): void {
    this.alTocar = funcion;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitado.set(deshabilitado);
  }

  protected alElegir(evento: Event): void {
    const elegido = (evento.target as HTMLSelectElement).value;
    this.valor.set(elegido);
    this.alCambiar(elegido);
  }

  protected alSalir(): void {
    this.alTocar();
  }
}
