// Lectura del payload de un JWT solo para saber cuándo vence y qué mostrar. Quien valida la firma es la API.
const MILISEGUNDOS_POR_SEGUNDO = 1000;

export function decodificarJwt(token: string): Record<string, unknown> | null {
  try {
    const base64 = (token.split('.')[1] ?? '').replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const datos: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return typeof datos === 'object' && datos !== null ? (datos as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

/** Instante (ms) en que vence el token, o `null` si no trae `exp`. */
export function obtenerVencimiento(token: string): number | null {
  const exp = decodificarJwt(token)?.['exp'];
  return typeof exp === 'number' ? exp * MILISEGUNDOS_POR_SEGUNDO : null;
}

export function estaVencido(token: string, ahora: number): boolean {
  const vence = obtenerVencimiento(token);
  return vence !== null && vence <= ahora;
}
