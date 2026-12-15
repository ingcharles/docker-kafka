/** Usuario con acceso a una empresa. */
export interface Miembro {
  usuarioId: string;
  email: string;
  nombres: string;
  apellidos: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
}
