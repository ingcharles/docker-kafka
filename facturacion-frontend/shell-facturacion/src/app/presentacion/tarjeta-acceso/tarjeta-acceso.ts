import { Component, input } from '@angular/core';

// Marco común de las pantallas sin sesión: panel de marca a un lado y el formulario al otro.
@Component({
  selector: 'app-tarjeta-acceso',
  templateUrl: './tarjeta-acceso.html',
})
export class TarjetaAcceso {
  readonly titulo = input.required<string>();
  readonly texto = input('');
}
