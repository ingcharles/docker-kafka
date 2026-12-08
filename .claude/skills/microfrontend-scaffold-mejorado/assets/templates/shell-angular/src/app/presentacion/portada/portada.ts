import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { obtenerRutaInicial } from '../../dominio/menu/menu';

// Portada: una tarjeta por módulo permitido.
@Component({
  selector: 'app-portada',
  imports: [RouterLink],
  templateUrl: './portada.html',
})
export class Portada {
  protected readonly estado = inject(EstadoShell);
  protected readonly obtenerRutaInicial = obtenerRutaInicial;
}
