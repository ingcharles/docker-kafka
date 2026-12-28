import { Component, inject, signal } from '@angular/core';
import { FachadaContrasena, LONGITUD_MINIMA_CONTRASENA } from '../../aplicacion/fachada-contrasena/fachada-contrasena';
import { CampoClave } from '../campo-clave/campo-clave';
import { TarjetaAcceso } from '../tarjeta-acceso/tarjeta-acceso';
import { Alerta } from '@facturacion-frontend/ui';

/** Ruta pública a la que apunta el enlace del correo (`?token=…`). */
export const RUTA_CONTRASENA = '/recuperar-password';

// Sin token pide el correo; con token deja definir la contraseña.
@Component({
  selector: 'app-contrasena',
  imports: [Alerta, CampoClave, TarjetaAcceso],
  templateUrl: './contrasena.html',
  providers: [FachadaContrasena],
})
export class Contrasena {
  protected readonly fachada = inject(FachadaContrasena);
  protected readonly minimo = LONGITUD_MINIMA_CONTRASENA;
  protected readonly token = new URLSearchParams(window.location.search).get('token');

  protected solicitar(evento: Event, correo: string): void {
    evento.preventDefault();
    void this.fachada.solicitar(correo);
  }

  protected readonly nueva = signal('');
  protected readonly repetida = signal('');

  protected restablecer(evento: Event): void {
    evento.preventDefault();
    void this.fachada.restablecer(this.token ?? '', this.nueva(), this.repetida());
  }
}
