import { DestroyRef, afterNextRender, computed, effect, inject, signal, type Signal } from '@angular/core';
import { NgControl, type AbstractControl, type ControlValueAccessor } from '@angular/forms';
import { describirErrorCampo } from './mensajes-validacion';
import { esObligatorio } from './validadores';

/** Lo que un componente de campo necesita para dibujarse en rojo, con su mensaje y la marca de obligatorio. */
export interface EstadoValidacion {
  /** El control es inválido y la persona ya lo tocó (salió del campo o presionó Guardar). */
  readonly invalido: Signal<boolean>;
  readonly mensaje: Signal<string | null>;
  readonly requerido: Signal<boolean>;
}

function armarEstado(obtenerControl: () => AbstractControl | null, version: Signal<number>): EstadoValidacion {
  const control = computed(() => {
    version();
    return obtenerControl();
  });
  const invalido = computed(() => {
    version();
    const actual = control();
    return actual !== null && actual.invalid && actual.touched;
  });
  return {
    invalido,
    mensaje: computed(() => (invalido() ? describirErrorCampo(control()?.errors ?? null) : null)),
    requerido: computed(() => esObligatorio(control())),
  };
}

/**
 * Para un componente que es el valor de un control (`ControlValueAccessor`) y se usa con `formControlName` o
 * `[formControl]`. Se llama en el inicializador de un campo de la clase. Registra el componente como accesor del
 * control (en lugar de `NG_VALUE_ACCESSOR`, para poder leer también su estado) y sigue los eventos del control:
 * valor, validez, tocado.
 */
export function crearEstadoValidacion(accesor: ControlValueAccessor): EstadoValidacion {
  const ngControl = inject(NgControl, { self: true, optional: true });
  const destruccion = inject(DestroyRef);
  const version = signal(0);
  if (ngControl) {
    ngControl.valueAccessor = accesor;
  }
  // El control de `formControlName` se enlaza después de crear el componente: se espera al primer renderizado.
  afterNextRender(() => {
    const suscripcion = ngControl?.control?.events.subscribe(() => version.update((valor) => valor + 1));
    destruccion.onDestroy(() => suscripcion?.unsubscribe());
    version.update((valor) => valor + 1);
  });
  return armarEstado(() => ngControl?.control ?? null, version);
}

/** Igual, para un componente que recibe el `FormControl` como entrada (`ui-campo-contrasena`). */
export function crearEstadoDeControl(control: Signal<AbstractControl>): EstadoValidacion {
  const version = signal(0);
  effect((alLimpiar) => {
    const suscripcion = control().events.subscribe(() => version.update((valor) => valor + 1));
    alLimpiar(() => suscripcion.unsubscribe());
  });
  return armarEstado(control, version);
}
