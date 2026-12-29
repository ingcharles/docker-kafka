import type { AccesoRapido } from '../../../dominio/menu/interfaces/acceso-rapido';

/** Lo que pinta la portada de un módulo. */
export interface TarjetaModulo {
  codigo: string;
  etiqueta: string;
  icono?: string;
  inicial: string;
  ruta: string;
  resumen: string;
  accesos: AccesoRapido[];
  restantes: number;
}
