/** Credencial de la empresa activa: el token con el que se opera esa empresa en las APIs de negocio. */
export interface CredencialEmpresa {
  readonly ruc: string;
  readonly token: string;
}
