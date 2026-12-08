import { Component, inject } from '@angular/core';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { InicioSesion } from '../inicio-sesion/inicio-sesion';
import { Marco } from '../marco/marco';

@Component({
  selector: 'app-root',
  imports: [Marco, InicioSesion],
  templateUrl: './raiz.html',
})
export class Raiz {
  protected readonly estado = inject(EstadoShell);

  constructor() {
    void this.estado.restaurar();
  }
}
