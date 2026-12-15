/** Lo que se escribe en el formulario. La identificación no cambia al editar (la API no la recibe). */
export interface DatosCliente {
  readonly tipoIdentificacion: string;
  readonly identificacion: string;
  readonly razonSocial: string;
  readonly correo: string;
  readonly direccion: string;
  readonly telefono: string;
}
