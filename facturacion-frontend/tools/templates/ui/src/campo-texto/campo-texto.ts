import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';
import { PREFIJO_CAMPO_TEXTO, armarIdentificador, generarSufijo } from '../identificador/identificador';

export type TipoCampoTexto = 'text' | 'search' | 'email' | 'number' | 'tel' | 'date';

/**
 * Campo de texto común con su etiqueta. Se usa con formularios reactivos como cualquier control
 * (`formControlName` o `[formControl]`); lleva `id` y `aria-label` (la etiqueta). Con `tipo="number"` el valor del
 * control es un número (o `null` si está vacío).
 */
@Component({
  selector: 'ui-campo-texto',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => CampoTexto), multi: true }],
  templateUrl: './campo-texto.html',
})
export class CampoTexto implements ControlValueAccessor {
  readonly etiqueta = input.required<string>();
  readonly identificador = input<string>();
  readonly tipo = input<TipoCampoTexto>('text');
  readonly marcador = input('');
  readonly maximoCaracteres = input<number>();
  readonly modoEntrada = input<string>();
  readonly autocompletar = input('off');

  protected readonly valor = signal<string | number>('');
  protected readonly deshabilitado = signal(false);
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
