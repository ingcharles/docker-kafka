import { Component, effect, inject } from '@angular/core';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { aplicarClaseColor } from '../../infraestructura/tema/tema';
import { CambioObligatorio } from '../cambio-obligatorio/cambio-obligatorio';
import { Contrasena, RUTA_CONTRASENA } from '../contrasena/contrasena';
import { InicioSesion } from '../inicio-sesion/inicio-sesion';
import { Marco } from '../marco/marco';

@Component({
  selector: 'app-root',
  imports: [Marco, InicioSesion, Contrasena, CambioObligatorio],
  templateUrl: './raiz.html',
})
export class Raiz {
  protected readonly estado = inject(EstadoShell);

  protected readonly enContrasena = window.location.pathname === RUTA_CONTRASENA;

  constructor() {
    void this.estado.restaurar();
    // Aquí y no en el marco: al cerrar sesión también tiene que quitarse el color de la empresa.
    effect(() => aplicarClaseColor(this.estado.claseColor()));
  }
}
