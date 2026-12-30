/** La contraseña fue correcta, pero falta el código del segundo factor. */
export interface DesafioAcceso {
  readonly desafio: string;
  /** La cuenta aún no configuró su aplicación de autenticación. */
  readonly requiereAlta: boolean;
}
