import type { AbstractControl } from '@angular/forms';

/**
 * Se llama al presionar Guardar o Enviar: marca todos los campos como tocados (los inválidos quedan en rojo con su
 * mensaje) y dice si el formulario puede enviarse. Si hay un error, lleva el foco al primero.
 */
export function exigirFormularioValido(formulario: AbstractControl, raiz?: ParentNode): boolean {
  formulario.markAllAsTouched();
  if (formulario.valid) {
    return true;
  }
  const primero = raiz?.querySelector<HTMLElement>('[aria-invalid="true"]');
  primero?.focus();
  return false;
}
