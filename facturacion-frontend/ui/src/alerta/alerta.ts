import { Component, computed, input } from '@angular/core';
import { Icono } from '../icono/icono';
import { ASPECTO_ALERTA } from './aspecto-alerta';
import type { TipoAlerta } from './tipos/tipo-alerta';

// Mensaje destacado de una pantalla. El texto se proyecta dentro del componente.
@Component({
  selector: 'ui-alerta',
  imports: [Icono],
  templateUrl: './alerta.html',
})
export class Alerta {
  readonly tipo = input<TipoAlerta>('error');

  protected readonly aspecto = computed(() => ASPECTO_ALERTA[this.tipo()]);
}
