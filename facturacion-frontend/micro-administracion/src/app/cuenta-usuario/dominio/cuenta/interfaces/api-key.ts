export interface ApiKey {
  id: string;
  nombre: string;
  ruc: string;
  rol: string;
  establecimiento?: string | null;
  puntoEmision?: string | null;
  fechaCreacion: string;
  fechaExpiracion: string;
  revocada: boolean;
}
