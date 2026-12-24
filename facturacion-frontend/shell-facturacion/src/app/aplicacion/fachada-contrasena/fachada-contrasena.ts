import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { RECUPERACION_CONTRASENA } from '../puertos';

export const LONGITUD_MINIMA_CONTRASENA = 8;
export const AVISO_CORREO_PEDIDO = 'Si el correo tiene una cuenta, en unos minutos llegará un enlace para definir la contraseña.';
export const AVISO_CONTRASENA_DEFINIDA = 'Contraseña guardada. Ya puedes iniciar sesión.';
export const ERROR_CONTRASENAS_DISTINTAS = 'Las contraseñas no coinciden.';
export const AVISO_CONTRASENA_CAMBIADA = 'Contraseña cambiada.';
export const ERROR_CONTRASENA_IGUAL_AL_CORREO = 'La contraseña no puede ser tu correo.';
export const ERROR_CONTRASENA_CORTA = `La contraseña debe tener al menos ${LONGITUD_MINIMA_CONTRASENA} caracteres.`;

function validar(contrasena: string, repetida: string): string | undefined {
  if (contrasena.length < LONGITUD_MINIMA_CONTRASENA) {
    return ERROR_CONTRASENA_CORTA;
  }
  return contrasena === repetida ? undefined : ERROR_CONTRASENAS_DISTINTAS;
}

// Caso de uso "definir o recuperar la contraseña" sin sesión.
@Injectable()
export class FachadaContrasena {
  private readonly recuperacion = inject(RECUPERACION_CONTRASENA);

  readonly aviso = signal<string | undefined>(undefined);
  readonly error = signal<string | undefined>(undefined);
  readonly ocupado = signal(false);

  solicitar(correo: string): Promise<void> {
    return this.ejecutar(AVISO_CORREO_PEDIDO, () => this.recuperacion.solicitar(correo.trim()));
  }

  async restablecer(token: string, contrasena: string, repetida: string): Promise<void> {
    const error = validar(contrasena, repetida);
    if (error) {
      this.error.set(error);
      return;
    }
    await this.ejecutar(AVISO_CONTRASENA_DEFINIDA, () => this.recuperacion.restablecer(token, contrasena));
  }

  /** Cambio obligatorio del primer ingreso; devuelve si se pudo, para volver a iniciar sesión con la nueva. */
  async cambiar(sesion: { token: string; correo: string }, actual: string, nueva: string, repetida: string): Promise<boolean> {
    const error = nueva.trim().toLowerCase() === sesion.correo.toLowerCase() ? ERROR_CONTRASENA_IGUAL_AL_CORREO : validar(nueva, repetida);
    if (error) {
      this.error.set(error);
      return false;
    }
    await this.ejecutar(AVISO_CONTRASENA_CAMBIADA, () => this.recuperacion.cambiar(sesion.token, actual, nueva));
    return this.error() === undefined;
  }

  private async ejecutar(aviso: string, accion: () => Promise<void>): Promise<void> {
    this.aviso.set(undefined);
    this.error.set(undefined);
    this.ocupado.set(true);
    try {
      await accion();
      this.aviso.set(aviso);
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
    } finally {
      this.ocupado.set(false);
    }
  }
}
