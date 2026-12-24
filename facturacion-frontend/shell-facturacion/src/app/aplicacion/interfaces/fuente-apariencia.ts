/** El color principal con el que una empresa quiere ver la aplicación. */
export interface FuenteApariencia {
  /** Código del color (p. ej. `VERDE`), o `null` si la empresa usa el de la plataforma. */
  obtener(ruc: string, tokenEmpresa: string): Promise<string | null>;
}
