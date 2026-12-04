import { Component, ViewEncapsulation, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { EstadoShell } from '../aplicacion/estado-shell';
import { obtenerRutaInicial } from '../dominio/menu';

// Portada: una tarjeta por módulo permitido.
@Component({
  selector: 'app-portada',
  imports: [RouterLink],
  encapsulation: ViewEncapsulation.None,
  templateUrl: './portada.html',
  styleUrl: './portada.css',
})
export class Portada {
  protected readonly estado = inject(EstadoShell);
  protected readonly obtenerRutaInicial = obtenerRutaInicial;
}
