/** Hasta dónde puede emitir un usuario: vacío = sin restricción en ese nivel (todos los establecimientos / todos los puntos). */
export interface AlcanceMiembro {
  establecimiento: string;
  puntoEmision: string;
}
