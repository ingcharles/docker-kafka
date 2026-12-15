/** Lo que el usuario edita y se envía al guardar o al pedir la vista previa. */
export interface DatosPlantilla {
  readonly asunto: string;
  readonly cuerpoHtml: string;
  readonly cuerpoTexto: string;
  readonly activa: boolean;
}
