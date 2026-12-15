export interface RequisitoContrasena {
  texto: string;
  cumplido: boolean;
  /** Obligatorio: sin él la API rechaza la contraseña. Los demás son recomendaciones. */
  obligatorio: boolean;
}
