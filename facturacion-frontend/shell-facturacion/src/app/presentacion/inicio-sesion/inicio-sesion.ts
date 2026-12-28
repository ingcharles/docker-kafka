import { Component, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { CONFIGURACION_SHELL, ErrorAutenticacion } from '../../aplicacion/puertos';
import { Alerta } from '@facturacion-frontend/ui';

import { CampoClave } from '../campo-clave/campo-clave';
import { TarjetaAcceso } from '../tarjeta-acceso/tarjeta-acceso';
@Component({
  selector: 'app-inicio-sesion',
  imports: [Alerta, CampoClave, TarjetaAcceso],
  templateUrl: './inicio-sesion.html',
})
export class InicioSesion {
  private readonly estado = inject(EstadoShell);
  protected readonly ayuda = inject(CONFIGURACION_SHELL).ayudaLogin;
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly ocupado = signal(false);
  protected readonly clave = signal('');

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
