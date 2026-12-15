/** Archivo elegido por el usuario, reducido a lo que el dominio necesita saber. */
export interface ArchivoElegido {
  readonly nombre: string;
  readonly tamano: number;
  readonly tipo: string;
}
