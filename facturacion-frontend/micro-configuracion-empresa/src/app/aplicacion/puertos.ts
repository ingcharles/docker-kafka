// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Certificado } from '../dominio/certificado/certificado';
import type { DatosEmpresa, Empresa } from '../dominio/empresa/empresa';
import type { DatosEstablecimiento, DatosPuntoEmision, Establecimiento, PuntoEmision } from '../dominio/establecimiento/establecimiento';

/** Datos de la empresa activa: la que el shell eligió y con cuyo token se opera. */
export interface RepositorioEmpresa {
  obtenerActiva(): Promise<Empresa | null>;
  actualizar(id: string, datos: DatosEmpresa): Promise<void>;
  /** Color de marca del RIDE (`#rrggbb`); vacío si no se configuró. */
  obtenerColor(id: string): Promise<string>;
  guardarColor(id: string, color: string): Promise<void>;
}

export interface RepositorioEstablecimientos {
  listar(empresaId: string, consulta: ConsultaPagina): Promise<Pagina<Establecimiento>>;
  crear(empresaId: string, datos: DatosEstablecimiento): Promise<void>;
  actualizar(empresaId: string, id: string, datos: Omit<DatosEstablecimiento, 'codigo'>): Promise<void>;
  listarPuntos(empresaId: string, establecimientoId: string, consulta: ConsultaPagina): Promise<Pagina<PuntoEmision>>;
  crearPunto(empresaId: string, establecimientoId: string, datos: DatosPuntoEmision): Promise<void>;
  actualizarPunto(empresaId: string, establecimientoId: string, id: string, datos: Omit<DatosPuntoEmision, 'codigo'>): Promise<void>;
}

/** Lo que se sabe del logo guardado (nunca su contenido). */
export interface InfoLogo {
  readonly tipo: string;
  readonly tamano: number;
}

export interface RepositorioCertificado {
  /** El certificado activo, o null si la empresa no tiene. */
  obtener(empresaId: string): Promise<Certificado | null>;
  subir(empresaId: string, archivo: File, contrasena: string): Promise<void>;
  revocar(empresaId: string): Promise<void>;
  obtenerLogo(empresaId: string): Promise<InfoLogo | null>;
  subirLogo(empresaId: string, archivo: File): Promise<void>;
  eliminarLogo(empresaId: string): Promise<void>;
}

export const REPOSITORIO_EMPRESA = new InjectionToken<RepositorioEmpresa>('RepositorioEmpresa');
export const REPOSITORIO_ESTABLECIMIENTOS = new InjectionToken<RepositorioEstablecimientos>('RepositorioEstablecimientos');
export const REPOSITORIO_CERTIFICADO = new InjectionToken<RepositorioCertificado>('RepositorioCertificado');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
