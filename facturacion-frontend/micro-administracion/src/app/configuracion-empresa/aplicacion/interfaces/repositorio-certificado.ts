import type { Certificado } from '../../dominio/certificado/interfaces/certificado';
import type { InfoLogo } from './info-logo';

export interface RepositorioCertificado {
  /** El certificado activo, o null si la empresa no tiene. */
  obtener(empresaId: string): Promise<Certificado | null>;
  subir(empresaId: string, archivo: File, contrasena: string): Promise<void>;
  revocar(empresaId: string): Promise<void>;
  obtenerLogo(empresaId: string): Promise<InfoLogo | null>;
  subirLogo(empresaId: string, archivo: File): Promise<void>;
  eliminarLogo(empresaId: string): Promise<void>;
}
