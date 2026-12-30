import { Component, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { CONFIGURACION_SHELL, ErrorAutenticacion } from '../../aplicacion/puertos';
import type { DesafioAcceso } from '../../dominio/sesion/interfaces/desafio-acceso';
import { Alerta } from '@facturacion-frontend/ui';

import { CampoClave } from '../campo-clave/campo-clave';
import { SegundoFactor } from '../segundo-factor/segundo-factor';
import { TarjetaAcceso } from '../tarjeta-acceso/tarjeta-acceso';
@Component({
  selector: 'app-inicio-sesion',
  imports: [Alerta, CampoClave, SegundoFactor, TarjetaAcceso],
  templateUrl: './inicio-sesion.html',
})
export class InicioSesion {
  private readonly estado = inject(EstadoShell);
  protected readonly ayuda = inject(CONFIGURACION_SHELL).ayudaLogin;
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly ocupado = signal(false);
  protected readonly clave = signal('');
  /** Con un desafío pendiente la pantalla pide el código en vez de la contraseña. */
  protected readonly desafio = signal<DesafioAcceso | null>(null);

  protected async enviar(evento: Event, usuario: string, clave: string): Promise<void> {
    evento.preventDefault();
    this.ocupado.set(true);
    this.error.set(undefined);
    try {
      this.desafio.set(await this.estado.iniciarSesion(usuario.trim(), clave));
    } catch (error) {
      this.error.set(error instanceof ErrorAutenticacion ? error.message : obtenerMensajeDeError(error));
    }
    this.ocupado.set(false);
  }

  protected volver(): void {
    this.desafio.set(null);
    this.clave.set('');
  }
}
