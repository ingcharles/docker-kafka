/** Lo que se escribe al agregar o cambiar un cobro de la nota de débito (la clave la pone la fachada). */
export interface DatosMotivo {
  readonly razon: string;
  readonly valor: number | null;
}
