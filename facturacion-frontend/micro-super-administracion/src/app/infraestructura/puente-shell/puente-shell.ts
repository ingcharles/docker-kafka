import { Injectable } from '@angular/core';
import type { Shell } from '../../aplicacion/interfaces/shell';

// Puente con el shell por eventos del navegador (contrato en references/contrato.md). Sin shell
// (npm run dev:solo) nadie responde y todo devuelve null: el micro sigue funcionando.
const MICRO = 'super-administracion';
/** Sin shell nadie responde: pasado este tiempo se entiende que no hay empresa (modo `dev:solo`). */
const ESPERA_EMPRESA_MS = 10_000;

function emitir(tipo: string, detalle?: unknown): void {
  window.dispatchEvent(new CustomEvent(tipo, { detail: detalle }));
}

/** Pide un dato al shell; el shell responde en el mismo ciclo o nadie responde. */
function pedir<T>(tipo: string): T | null {
  let respuesta: T | null = null;
  emitir(tipo, { respond: (valor: T) => (respuesta = valor) });
  return respuesta;
}

/** Token de la sesión (solo lo guarda el shell). Lo usa el interceptor de autenticación. */
export function obtenerToken(): string | null {
  return pedir<string | null>('mfe:token-request');
}

/** La API respondió 401: el shell cierra la sesión. */
export function avisarNoAutorizado(): void {
  emitir('mfe:unauthorized');
}

/** Errores no controlados hacia la telemetría del shell. El mensaje no debe llevar datos personales. */
export function reportarError(mensaje: string): void {
  emitir('mfe:error', { mfe: MICRO, mensaje });
}

/** Empresa activa y su token (el que usa el shell para operarla); null si no hay empresa elegida o el micro corre solo. */
export function obtenerCredencialEmpresa(): Promise<{ ruc: string; token: string } | null> {
  return new Promise((resolver) => {
    const temporizador = setTimeout(() => resolver(null), ESPERA_EMPRESA_MS);
    emitir('mfe:company-request', {
      respond: (credencial: { ruc: string; token: string } | null) => {
        clearTimeout(temporizador);
        resolver(credencial);
      },
    });
  });
}

@Injectable()
export class ShellNavegador implements Shell {
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return pedir<readonly string[]>('mfe:permissions-request');
  }

  navegar(ruta: string): void {
    emitir('mfe:navigate', { mfe: MICRO, path: ruta });
  }

  ponerMigas(migas: readonly { label: string; href?: string }[]): void {
    emitir('mfe:breadcrumb', { mfe: MICRO, items: migas });
  }

  avisarEmpresaCreada(ruc: string): void {
    emitir('mfe:company-created', { ruc });
  }
}
