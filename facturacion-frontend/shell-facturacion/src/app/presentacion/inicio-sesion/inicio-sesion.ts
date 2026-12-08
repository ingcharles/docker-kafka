import { Component, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { CONFIGURACION_SHELL, ErrorAutenticacion } from '../../aplicacion/puertos';

@Component({
  selector: 'app-inicio-sesion',
  templateUrl: './inicio-sesion.html',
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
