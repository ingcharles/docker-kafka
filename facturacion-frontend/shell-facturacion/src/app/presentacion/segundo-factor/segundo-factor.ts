import { Component, inject, input, output, signal } from '@angular/core';
import type { OnInit } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { Alerta } from '@facturacion-frontend/ui';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { ServicioSesion } from '../../aplicacion/servicio-sesion/servicio-sesion';
import type { AltaSegundoFactor } from '../../dominio/sesion/interfaces/alta-segundo-factor';
import type { DesafioAcceso } from '../../dominio/sesion/interfaces/desafio-acceso';
import type { SesionSegundoFactor } from '../../dominio/sesion/interfaces/sesion-segundo-factor';
import { TarjetaAcceso } from '../tarjeta-acceso/tarjeta-acceso';

// Segundo paso del inicio de sesión: la primera vez configura la aplicación de autenticación; después solo pide el código.
@Component({
  selector: 'app-segundo-factor',
  imports: [Alerta, TarjetaAcceso],
  templateUrl: './segundo-factor.html',
})
export class SegundoFactor implements OnInit {
  private readonly estado = inject(EstadoShell);
  private readonly sesiones = inject(ServicioSesion);

  readonly desafio = input.required<DesafioAcceso>();
  readonly cancelar = output<void>();

  protected readonly alta = signal<AltaSegundoFactor | null>(null);
  /** Sesión ya concedida que espera a que se anoten los códigos de recuperación. */
  protected readonly concedida = signal<SesionSegundoFactor | null>(null);
  protected readonly error = signal<string | undefined>(undefined);
  protected readonly ocupado = signal(false);

  async ngOnInit(): Promise<void> {
    if (this.desafio().requiereAlta) {
      await this.intentar(async () => this.alta.set(await this.sesiones.prepararSegundoFactor(this.desafio().desafio)));
    }
  }

  protected async verificar(evento: Event, codigo: string): Promise<void> {
    evento.preventDefault();
    await this.intentar(async () => {
      const sesion = await this.sesiones.verificarSegundoFactor(this.desafio().desafio, codigo.trim());
      if (sesion.codigosRecuperacion) {
        this.concedida.set(sesion);
      } else {
        await this.estado.abrirSesion(sesion.token);
      }
    });
  }

  protected async continuar(token: string): Promise<void> {
    await this.intentar(() => this.estado.abrirSesion(token));
  }

  private async intentar(accion: () => Promise<void>): Promise<void> {
    this.ocupado.set(true);
    this.error.set(undefined);
    try {
      await accion();
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
    }
    this.ocupado.set(false);
  }
}
