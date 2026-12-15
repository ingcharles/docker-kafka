import { Component, computed, input, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { PREFIJO_CAMPO_ARCHIVO, armarIdentificador, generarSufijo } from '../identificador/identificador';
import { normalizarColumnas } from '../rejilla/columnas';
import { crearEstadoValidacion } from '../validacion/estado-validacion';

/**
 * Elegir un archivo del equipo, con su etiqueta. Se usa con formularios reactivos como cualquier control
 * (`formControlName` o `[formControl]`); el valor del control es el `File` elegido o `null`. Lleva `id` y `aria-label`
 * (la etiqueta). El tipo y el tamaño los valida la pantalla (dominio), no el control.
 */
@Component({
  selector: 'ui-campo-archivo',
  templateUrl: './campo-archivo.html',
})
export class CampoArchivo implements ControlValueAccessor {
  readonly etiqueta = input.required<string>();
  /** Columnas (1 a 12) que ocupa en un formulario en rejilla; sin valor usa el ancho por defecto del formulario. */
  readonly columnas = input<number | undefined, number | string | null | undefined>(undefined, { transform: normalizarColumnas });
  readonly identificador = input<string>();
  /** Tipos que ofrece el selector del sistema, por ejemplo `.p12,.pfx` o `image/png,image/jpeg`. */
  readonly aceptar = input('');

  protected readonly nombre = signal('');
  protected readonly deshabilitado = signal(false);
  /** Estado rojo, mensaje y marca de obligatorio según los validadores del control. */
  protected readonly validacion = crearEstadoValidacion(this);
  private readonly generado = generarSufijo(PREFIJO_CAMPO_ARCHIVO);
  protected readonly id = computed(() => armarIdentificador(PREFIJO_CAMPO_ARCHIVO, this.identificador(), this.generado));

  private alCambiar: (valor: File | null) => void = () => undefined;
  private alTocar: () => void = () => undefined;

  /** Un valor vacío (por ejemplo `reset()`) limpia el nombre mostrado. */
  writeValue(valor: File | null): void {
    this.nombre.set(valor?.name ?? '');
  }

  registerOnChange(funcion: (valor: File | null) => void): void {
    this.alCambiar = funcion;
  }

  registerOnTouched(funcion: () => void): void {
    this.alTocar = funcion;
  }

  setDisabledState(deshabilitado: boolean): void {
    this.deshabilitado.set(deshabilitado);
  }

  protected alElegir(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.item(0) ?? null;
    this.nombre.set(archivo?.name ?? '');
    this.alCambiar(archivo);
  }

  protected alSalir(): void {
    this.alTocar();
  }
}
