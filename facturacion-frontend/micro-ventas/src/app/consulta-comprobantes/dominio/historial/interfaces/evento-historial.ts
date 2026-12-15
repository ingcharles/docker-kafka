import type { OrigenEvento } from '../tipos/origen-evento';

export interface EventoHistorial {
  readonly fecha: string;
  readonly origen: OrigenEvento;
  readonly texto: string;
}
