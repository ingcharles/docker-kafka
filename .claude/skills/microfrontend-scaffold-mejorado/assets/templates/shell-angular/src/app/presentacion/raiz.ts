import { Component, inject } from '@angular/core';
import { EstadoShell } from '../aplicacion/estado-shell';
import { InicioSesion } from './inicio-sesion';
import { Marco } from './marco';

@Component({
  selector: 'app-root',
  imports: [Marco, InicioSesion],
  templateUrl: './raiz.html',
  styleUrl: './raiz.css',
})
export class Raiz {
  protected readonly estado = inject(EstadoShell);

  constructor() {
    void this.estado.restaurar();
  }
}
