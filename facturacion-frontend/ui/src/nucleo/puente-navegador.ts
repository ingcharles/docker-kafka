import type { CredencialEmpresa } from './interfaces/credencial-empresa';
// Puente de bajo nivel con el shell por eventos del navegador (contrato en references/contrato.md). Sin shell
// (npm run dev:solo) nadie responde y todo devuelve null: el micro sigue funcionando.

/** Sin shell nadie responde: pasado este tiempo se entiende que no hay empresa (modo `dev:solo`). */
const ESPERA_EMPRESA_MS = 10_000;

/** El shell lo emite al cambiar de empresa: los listados abiertos se vuelven a pedir con el token de la nueva. */
export const EVENTO_EMPRESA_CAMBIADA = 'mfe:company-changed';

export function emitir(tipo: string, detalle?: unknown): void {
  window.dispatchEvent(new CustomEvent(tipo, { detail: detalle }));
}

/** Pide un dato al shell; el shell responde en el mismo ciclo o nadie responde. */
export function pedir<T>(tipo: string): T | null {
  let respuesta: T | null = null;
  emitir(tipo, { respond: (valor: T) => (respuesta = valor) });
  return respuesta;
}

/** Token de la sesión (solo lo guarda el shell): sirve para la API de identidad. */
export function obtenerToken(): string | null {
  return pedir<string | null>('mfe:token-request');
}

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
export function reportarError(micro: string, mensaje: string): void {
  emitir('mfe:error', { mfe: micro, mensaje });
}
