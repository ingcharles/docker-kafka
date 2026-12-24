import { signal } from '@angular/core';

/**
 * Una fila de una tabla que se agrega o se cambia en un diálogo. El editor trabaja sobre la fila real (así conserva sus
 * cálculos) y, si se cancela, se ejecuta lo necesario para dejar la tabla como estaba.
 */
export class EdicionFila {
  readonly clave = signal<number | null>(null);
  readonly esNueva = signal(false);
  private deshacer: () => void = () => undefined;

  abrirNueva(clave: number, quitar: () => void): void {
    this.abrir(clave, quitar, true);
  }

  abrirExistente(clave: number, restaurar: () => void): void {
    this.abrir(clave, restaurar, false);
  }

  aceptar(): void {
    this.clave.set(null);
  }

  cancelar(): void {
    this.deshacer();
    this.clave.set(null);
  }

  private abrir(clave: number, deshacer: () => void, esNueva: boolean): void {
    this.deshacer = deshacer;
    this.esNueva.set(esNueva);
    this.clave.set(clave);
  }
}
