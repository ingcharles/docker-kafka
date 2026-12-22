/** Lo que se escribe para crear o cambiar un nodo del menú; un texto vacío significa "no aplica". */
export interface DatosOpcion {
  codigo: string;
  padre: string;
  etiqueta: string;
  orden: number;
  icono: string;
  modulo: string;
  ruta: string;
  permiso: string;
}
