import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import type { CambioContrasena } from '../../dominio/cuenta/interfaces/cambio-contrasena';
import type { Perfil } from '../../dominio/cuenta/interfaces/perfil';
import type { PerfilEditable } from '../../dominio/cuenta/interfaces/perfil-editable';
import { validarCambioContrasena, validarPerfil } from '../../dominio/formularios/formularios';
import { REPOSITORIO_PERFIL, SHELL } from '../puertos';

const SEPARADOR_ERRORES = ' ';
const ETIQUETA_MIGAS = 'Mi perfil';

export const AVISO_PERFIL_GUARDADO = 'Datos guardados.';
export const AVISO_CONTRASENA_CAMBIADA = 'Contraseña cambiada.';

// Fachada del perfil del usuario: ver y editar nombres y apellidos, y cambiar su contraseña.
@Injectable()
export class FachadaPerfil {
  private readonly shell = inject(SHELL);
  private readonly repositorio = inject(REPOSITORIO_PERFIL);

  readonly perfil = signal<Perfil | null>(null);
  readonly ocupado = signal(false);
  readonly aviso = signal<string | undefined>(undefined);
  readonly error = signal<string | undefined>(undefined);

  async cargar(): Promise<void> {
    this.shell.ponerMigas([{ label: ETIQUETA_MIGAS }]);
    await this.ejecutar(undefined, async () => this.perfil.set(await this.repositorio.obtener()));
  }

  async guardar(datos: PerfilEditable): Promise<boolean> {
    const errores = validarPerfil(datos);
    if (errores.length > 0) {
      this.aviso.set(undefined);
      this.error.set(errores.join(SEPARADOR_ERRORES));
      return false;
    }
    return this.ejecutar(AVISO_PERFIL_GUARDADO, async () => {
      await this.repositorio.actualizar({ nombres: datos.nombres.trim(), apellidos: datos.apellidos.trim() });
      this.perfil.set(await this.repositorio.obtener());
      this.shell.avisarPerfilActualizado(describirNombre(this.perfil()));
    });
  }

  async cambiarContrasena(datos: CambioContrasena, confirmacion: string): Promise<boolean> {
    const errores = validarCambioContrasena(datos, confirmacion);
    if (errores.length > 0) {
      this.aviso.set(undefined);
      this.error.set(errores.join(SEPARADOR_ERRORES));
      return false;
    }
    return this.ejecutar(AVISO_CONTRASENA_CAMBIADA, () => this.repositorio.cambiarContrasena(datos));
  }

  private async ejecutar(avisoExito: string | undefined, accion: () => Promise<void>): Promise<boolean> {
    this.ocupado.set(true);
    this.aviso.set(undefined);
    this.error.set(undefined);
    try {
      await accion();
      this.aviso.set(avisoExito);
      return true;
    } catch (error) {
      this.error.set(obtenerMensajeDeError(error));
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }
}

/** Nombre completo tal como lo muestra la barra superior del shell. */
function describirNombre(perfil: Perfil | null): string {
  return perfil ? `${perfil.nombres} ${perfil.apellidos}`.trim() : '';
}
