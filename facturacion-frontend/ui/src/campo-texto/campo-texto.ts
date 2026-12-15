import { Component, computed, input, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { PREFIJO_CAMPO_TEXTO, armarIdentificador, generarSufijo } from '../identificador/identificador';
import { normalizarColumnas } from '../rejilla/columnas';
import { crearEstadoValidacion } from '../validacion/estado-validacion';
import type { TipoCampoTexto } from './tipos/tipo-campo-texto';

/**
 * Campo de texto común con su etiqueta. Se usa con formularios reactivos como cualquier control
 * (`formControlName` o `[formControl]`); lleva `id` y `aria-label` (la etiqueta). Con `tipo="number"` el valor del
 * control es un número (o `null` si está vacío).
 */
@Component({
  selector: 'ui-campo-texto',
  templateUrl: './campo-texto.html',
})
export class CampoTexto implements ControlValueAccessor {
  readonly etiqueta = input.required<string>();
  /** Columnas (1 a 12) que ocupa en un formulario en rejilla; sin valor usa el ancho por defecto del formulario. */
  readonly columnas = input<number | undefined, number | string | null | undefined>(undefined, { transform: normalizarColumnas });
  readonly identificador = input<string>();
  readonly tipo = input<TipoCampoTexto>('text');
  readonly marcador = input('');
  readonly maximoCaracteres = input<number>();
  readonly modoEntrada = input<string>();
  readonly autocompletar = input('off');

  protected readonly valor = signal<string | number>('');
  protected readonly deshabilitado = signal(false);
  /** Estado rojo, mensaje y marca de obligatorio según los validadores del control. */
  protected readonly validacion = crearEstadoValidacion(this);
  private readonly generado = generarSufijo(PREFIJO_CAMPO_TEXTO);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_CAMPO_TEXTO, this.identificador(), this.generado));

  private alCambiar: (valor: string | number | null) => void = () => undefined;
  private alTocar: () => void = () => undefined;

  writeValue(valor: string | number | null): void {
    this.valor.set(valor ?? '');
  }

  registerOnChange(funcion: (valor: string | number | null) => void): void {
    this.alCambiar = funcion;
  }

  registerOnTouched(funcion: () => void): void {
    this.alTocar = funcion;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitado.set(deshabilitado);
  }

  protected alEscribir(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.valor.set(texto);
    this.alCambiar(this.tipo() === 'number' ? (texto === '' ? null : Number(texto)) : texto);
  }

  protected alSalir(): void {
    this.alTocar();
  }
}
