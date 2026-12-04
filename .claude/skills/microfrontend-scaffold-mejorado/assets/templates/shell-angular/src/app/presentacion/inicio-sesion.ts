import { Component, ViewEncapsulation, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@__PROJECT__/comun';
import { EstadoShell } from '../aplicacion/estado-shell';
import { CONFIGURACION_SHELL, ErrorAutenticacion } from '../aplicacion/puertos';

@Component({
  selector: 'app-inicio-sesion',
  encapsulation: ViewEncapsulation.None,
  templateUrl: './inicio-sesion.html',
  styleUrl: './inicio-sesion.css',
})
export class InicioSesion {
  private readonly estado = inject(EstadoShell);
  protected readonly ayuda = inject(CONFIGURACION_SHELL).ayudaLogin;
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly ocupado = signal(false);

  protected async enviar(evento: Event, usuario: string, clave: string): Promise<void> {
    evento.preventDefault();
    this.ocupado.set(true);
    this.error.set(undefined);
    try {
      await this.estado.iniciarSesion(usuario.trim(), clave);
    } catch (error) {
      this.error.set(error instanceof ErrorAutenticacion ? error.message : obtenerMensajeDeError(error));
      this.ocupado.set(false);
    }
  }
}
