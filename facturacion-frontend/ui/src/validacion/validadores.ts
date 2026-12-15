import { Validators, type AbstractControl, type ValidationErrors, type ValidatorFn } from '@angular/forms';

/**
 * Campo obligatorio: como `Validators.required`, pero un texto de solo espacios también cuenta como vacío. Las
 * pantallas usan este validador; los componentes de `ui` lo reconocen para marcar el campo con un asterisco.
 */
export const obligatorio: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor: unknown = control.value;
  const vacio = valor === null || valor === undefined || (typeof valor === 'string' && valor.trim() === '');
  return vacio ? { required: true } : null;
};

/** Obligatorio solo mientras `condicion()` sea verdadera (por ejemplo, el número de resolución si es gran contribuyente). */
export function obligatorioSi(condicion: () => boolean): ValidatorFn {
  return (control) => (condicion() ? obligatorio(control) : null);
}

/** Texto que debe cumplir una expresión; `mensaje` es lo que verá la persona si no la cumple (vacío no se evalúa). */
export function conFormato(patron: RegExp, mensaje: string): ValidatorFn {
  return (control) => {
    const valor: unknown = control.value;
    if (typeof valor !== 'string' || valor.trim() === '' || patron.test(valor.trim())) {
      return null;
    }
    return { formato: { mensaje } };
  };
}

/** `true` si el control exige un valor (con `obligatorio` o con `Validators.required`). */
export function esObligatorio(control: AbstractControl | null): boolean {
  return control !== null && (control.hasValidator(obligatorio) || control.hasValidator(Validators.required));
}
