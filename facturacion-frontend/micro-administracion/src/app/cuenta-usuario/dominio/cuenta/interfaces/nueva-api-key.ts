/** Datos para crear una api-key; `establecimiento` y `puntoEmision` la acotan (vacíos = toda la empresa). */
export interface NuevaApiKey {
  nombre: string;
  ruc: string;
  expiracionEnDias: number;
  establecimiento?: string;
  puntoEmision?: string;
}
