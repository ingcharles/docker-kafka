import { Component, inject, signal } from '@angular/core';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { FachadaContrasena, LONGITUD_MINIMA_CONTRASENA } from '../../aplicacion/fachada-contrasena/fachada-contrasena';
import { CampoClave } from '../campo-clave/campo-clave';
import { TarjetaAcceso } from '../tarjeta-acceso/tarjeta-acceso';
import { Alerta } from '@facturacion-frontend/ui';

// Primer ingreso: la cuenta usa su contraseña inicial y no puede entrar hasta cambiarla.
@Component({
  selector: 'app-cambio-obligatorio',
  imports: [Alerta, CampoClave, TarjetaAcceso],
  templateUrl: './cambio-obligatorio.html',
  providers: [FachadaContrasena],
})
export class CambioObligatorio {
  protected readonly estado = inject(EstadoShell);
  protected readonly fachada = inject(FachadaContrasena);
  protected readonly minimo = LONGITUD_MINIMA_CONTRASENA;
  protected readonly actual = signal('');
  protected readonly nueva = signal('');
  protected readonly repetida = signal('');

  protected async guardar(evento: Event): Promise<void> {
    evento.preventDefault();
    const sesion = this.estado.sesion();
    const correo = sesion?.usuario.correo;
    if (!sesion || !correo) {
      return;
    }
    if (await this.fachada.cambiar({ token: sesion.token, correo }, this.actual(), this.nueva(), this.repetida())) {
      // La sesión con la que se cambió seguía limitada: se abre una nueva con la contraseña elegida. Con segundo
      // factor hace falta el código, así que se vuelve a la pantalla de inicio de sesión.
      if (await this.estado.iniciarSesion(correo, this.nueva())) {
        this.estado.cerrarSesion();
      }
    }
  }
}
