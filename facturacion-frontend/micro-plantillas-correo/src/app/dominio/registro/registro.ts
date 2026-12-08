// Ejemplo de dominio del micro: datos y reglas puras, sin Angular ni HTTP. Reemplázalo por el de tu módulo.
export interface Registro {
  id: string;
  nombre: string;
}

export const LONGITUD_MAXIMA_NOMBRE = 80;
const IDIOMA_ORDEN = 'es';

/** Mensaje del problema, o `null` si el nombre es válido. */
export function validarNombre(nombre: string): string | null {
  const limpio = nombre.trim();
  if (!limpio) {
    return 'El nombre es obligatorio.';
  }
  if (limpio.length > LONGITUD_MAXIMA_NOMBRE) {
    return `El nombre admite hasta ${LONGITUD_MAXIMA_NOMBRE} caracteres.`;
  }
  return null;
}

export function ordenarPorNombre(registros: readonly Registro[]): Registro[] {
  return [...registros].sort((a, b) => a.nombre.localeCompare(b.nombre, IDIOMA_ORDEN));
}
