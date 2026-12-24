export interface RecuperacionContrasena {
  /** Pide el correo con el enlace; la API responde igual exista o no la cuenta. */
  solicitar(correo: string): Promise<void>;
  /** Fija la contraseña con el token de un solo uso que llegó por correo. */
  restablecer(token: string, contrasena: string): Promise<void>;
  /** Cambia la contraseña de quien tiene la sesión. */
  cambiar(tokenSesion: string, actual: string, nueva: string): Promise<void>;
}
