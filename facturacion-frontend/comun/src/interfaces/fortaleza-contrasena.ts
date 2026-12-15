import type { NivelFortaleza } from '../tipos/nivel-fortaleza';
import type { RequisitoContrasena } from './requisito-contrasena';

export interface FortalezaContrasena {
  nivel: NivelFortaleza;
  etiqueta: string;
  /** De 0 a 4, para dibujar la barra. */
  segmentos: number;
  requisitos: readonly RequisitoContrasena[];
  /** Una frase con lo más útil que falta, o vacía si ya es alta. */
  sugerencia: string;
}
