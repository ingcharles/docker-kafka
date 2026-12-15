/** Empresa a la que pertenece el usuario, con su rol y alcance. */
export interface EmpresaRol {
  ruc: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
  razonSocial?: string | null;
}
