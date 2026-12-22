/** Un rol que se puede dar a una persona dentro de una empresa: el código lo usa la API y el nombre es el que se muestra. */
export interface RolAsignable {
  codigo: string;
  nombre: string;
  descripcion: string;
}
