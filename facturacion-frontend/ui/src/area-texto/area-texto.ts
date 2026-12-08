import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';
import { PREFIJO_AREA_TEXTO, armarIdentificador, generarSufijo } from '../identificador/identificador';

const FILAS_POR_DEFECTO = 6;

/**
 * Texto de varias líneas con su etiqueta (cuerpo de un correo, observaciones). Se usa con formularios reactivos como
 * cualquier control (`formControlName` o `[formControl]`); lleva `id` y `aria-label` (la etiqueta).
 */
@Component({
  selector: 'ui-area-texto',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => AreaTexto), multi: true }],
  templateUrl: './area-texto.html',
})
export class AreaTexto implements ControlValueAccessor {
  readonly etiqueta = input.required<string>();
  readonly identificador = input<string>();
  readonly filas = input(FILAS_POR_DEFECTO);
  readonly marcador = input('');
  readonly maximoCaracteres = input<number>();
  /** Letra de ancho fijo, para código como HTML. */
  readonly monoespaciado = input(false);

  protected readonly valor = signal('');
  protected readonly deshabilitado = signal(false);
  private readonly generado = generarSufijo(PREFIJO_AREA_TEXTO);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_AREA_TEXTO, this.identificador(), this.generado));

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

  protected alEscribir(evento: Event): void {
    const texto = (evento.target as HTMLTextAreaElement).value;
    this.valor.set(texto);
    this.alCambiar(texto);
  }

  protected alSalir(): void {
    this.alTocar();
  }
}
