import { Component, computed, input } from '@angular/core';
import { ICONOS, ICONO_POR_DEFECTO } from './iconos';
import type { NombreIcono } from './tipos/nombre-icono';

/** Icono decorativo (el texto accesible lo pone el botón que lo contiene). Hereda el color del texto. */
@Component({
  selector: 'ui-icono',
  templateUrl: './icono.html',
})
export class Icono {
  /** Nombre del icono; puede venir de la base de datos, y si no existe en el catálogo se pinta un punto. */
  readonly nombre = input.required<string>();
  protected readonly trazos = computed(() => ICONOS[this.nombre() as NombreIcono] ?? ICONOS[ICONO_POR_DEFECTO]);
}
