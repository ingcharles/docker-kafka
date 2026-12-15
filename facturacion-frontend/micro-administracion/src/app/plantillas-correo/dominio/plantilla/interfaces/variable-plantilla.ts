/** Variable que se puede escribir en la plantilla (`marcador` es el texto con dobles llaves). */
export interface VariablePlantilla {
  readonly nombre: string;
  readonly marcador: string;
  readonly descripcion: string;
}
