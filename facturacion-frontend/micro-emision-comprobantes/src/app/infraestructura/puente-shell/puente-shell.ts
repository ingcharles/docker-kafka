import { Injectable } from '@angular/core';
import type { Shell } from '../../aplicacion/puertos';

// Puente con el shell por eventos del navegador (contrato en references/contrato.md). Sin shell
// (npm run dev:solo) nadie responde y todo devuelve null: el micro sigue funcionando.
const MICRO = 'emision-comprobantes';

function emitir(tipo: string, detalle?: unknown): void {
  window.dispatchEvent(new CustomEvent(tipo, { detail: detalle }));
}

/** Pide un dato al shell; el shell responde en el mismo ciclo o nadie responde. */
function pedir<T>(tipo: string): T | null {
  let respuesta: T | null = null;
  emitir(tipo, { respond: (valor: T) => (respuesta = valor) });
  return respuesta;
}

/** Credencial de la empresa activa: este micro opera una empresa, así que su API pide el token de la empresa. */
export interface CredencialEmpresa {
  readonly ruc: string;
  readonly token: string;
}

/** Sin shell nadie responde: pasado este tiempo se entiende que no hay empresa (modo `dev:solo`). */
const ESPERA_EMPRESA_MS = 10_000;

/** Pide al shell la empresa activa y su token (el shell lo renueva solo antes de que venza). */
export function obtenerCredencialEmpresa(): Promise<CredencialEmpresa | null> {
  return new Promise((resolver) => {
    const temporizador = setTimeout(() => resolver(null), ESPERA_EMPRESA_MS);
    emitir('mfe:company-request', {
      respond: (credencial: CredencialEmpresa | null) => {
        clearTimeout(temporizador);
        resolver(credencial);
      },
    });
  });
}

/** La API respondió 401: el shell cierra la sesión. */
export function avisarNoAutorizado(): void {
  emitir('mfe:unauthorized');
}

/** Errores no controlados hacia la telemetría del shell. El mensaje no debe llevar datos personales. */
export function reportarError(mensaje: string): void {
  emitir('mfe:error', { mfe: MICRO, mensaje });
}

@Injectable()
export class ShellNavegador implements Shell {
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return pedir<readonly string[]>('mfe:permissions-request');
  }

  navegar(ruta: string): void {
    emitir('mfe:navigate', { mfe: MICRO, path: ruta });
  }

  abrirEnModulo(modulo: string, ruta: string): void {
    emitir('mfe:navigate', { mfe: modulo, path: ruta });
  }

  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    emitir('mfe:breadcrumb', { mfe: MICRO, items: migas });
  }
}
