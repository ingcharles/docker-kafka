import type { Punto } from './punto';

/** Lo que se toma al empezar a arrastrar: dónde estaba el puntero y la ventana, y hasta dónde puede llegar. */
export interface InicioArrastre {
  punteroId: number;
  puntero: Punto;
  desplazamiento: Punto;
  minimo: Punto;
  maximo: Punto;
}
