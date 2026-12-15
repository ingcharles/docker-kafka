import type { Signal } from '@angular/core';

/** Lo que un componente de campo necesita para dibujarse en rojo, con su mensaje y la marca de obligatorio. */
export interface EstadoValidacion {
  /** El control es inválido y la persona ya lo tocó (salió del campo o presionó Guardar). */
  readonly invalido: Signal<boolean>;
  readonly mensaje: Signal<string | null>;
  readonly requerido: Signal<boolean>;
}
