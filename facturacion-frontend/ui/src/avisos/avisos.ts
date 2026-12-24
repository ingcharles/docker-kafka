import { Component, computed, input } from '@angular/core';

// Resultado de la última acción y errores de una pantalla. Los textos vacíos no se pintan.
@Component({
  selector: 'ui-avisos',
  templateUrl: './avisos.html',
})
export class Avisos {
  readonly aviso = input<string | null | undefined>();
  readonly errores = input<readonly (string | null | undefined)[]>([]);

  protected readonly visibles = computed(() => this.errores().filter((error): error is string => !!error));
}
