import { Injectable } from '@angular/core';
import type { Shell } from '../../aplicacion/puertos';

// Puente con el shell por eventos del navegador (contrato en references/contrato.md). Sin shell
// (npm run dev:solo) nadie responde y todo devuelve null: el micro sigue funcionando.
const MICRO = 'cuenta-usuario';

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

  avisarPerfilActualizado(nombre: string): void {
    emitir('mfe:profile-updated', { nombre });
  }
}
