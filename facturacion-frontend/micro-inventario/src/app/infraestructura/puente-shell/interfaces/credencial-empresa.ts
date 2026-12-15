/** Credencial de la empresa activa: este micro opera una empresa, así que su API pide el token de la empresa. */
export interface CredencialEmpresa {
  readonly ruc: string;
  readonly token: string;
}
