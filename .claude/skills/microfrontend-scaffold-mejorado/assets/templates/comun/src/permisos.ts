// Permisos como texto: "modulo:accion" exacto, "modulo:*" (todo el módulo) o "*" (todo).
// Solo deciden qué se muestra; quien autoriza de verdad es la API.
export const PERMISO_TOTAL = '*';
const COMODIN_MODULO = ':*';

export function puede(permisos: readonly string[], requerido?: string): boolean {
  if (!requerido) {
    return true;
  }
  return permisos.some(
    (p) =>
      p === PERMISO_TOTAL ||
      p === requerido ||
      (p.endsWith(COMODIN_MODULO) && requerido.startsWith(quitarAsterisco(p))),
  );
}

/** "ventas:*" → "ventas:" */
function quitarAsterisco(permiso: string): string {
  return permiso.slice(0, permiso.length - PERMISO_TOTAL.length);
}
