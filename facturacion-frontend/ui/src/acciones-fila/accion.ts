import type { NombreIcono } from '../icono/iconos';

/** Acción por fila (revocar, editar…): se ve como icono y su `etiqueta` es el tooltip y el texto accesible. */
export interface AccionTabla<T> {
  etiqueta: string;
  icono: NombreIcono;
  /** Decide para qué filas aparece. */
  visible?: (fila: T) => boolean;
  ejecutar: (fila: T) => void;
}
