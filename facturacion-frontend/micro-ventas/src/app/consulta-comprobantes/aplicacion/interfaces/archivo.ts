/** Un archivo que devolvió la API, listo para entregar al navegador. */
export interface Archivo {
  readonly nombre: string;
  readonly tipo: string;
  readonly contenido: Blob;
}
