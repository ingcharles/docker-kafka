// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type {
  AlcanceMiembro, EfectoPermiso, EstablecimientoEmpresa, Excepcion, FiltroMiembros, Miembro, NuevoMiembro, Permiso, PuntoEmisionEmpresa,
} from '../dominio/accesos/accesos';

/** Cada listado pide una página a la API: el servidor ordena, filtra y corta en la base de datos. */
export interface RepositorioMiembros {
  listar(ruc: string, consulta: ConsultaPagina, filtros: FiltroMiembros): Promise<Pagina<Miembro>>;
  agregar(ruc: string, datos: NuevoMiembro): Promise<void>;
  /** La API reemplaza el rol y el alcance juntos (y revoca las api-keys): siempre se envían los dos. */
  cambiarAcceso(ruc: string, usuarioId: string, rol: string, alcance: AlcanceMiembro): Promise<void>;
  revocar(ruc: string, usuarioId: string): Promise<void>;
}

/** Establecimientos y puntos de emisión de la empresa activa, para elegir hasta dónde puede emitir un usuario (firma-electronica-service). */
export interface RepositorioSedes {
  listarEstablecimientos(): Promise<readonly EstablecimientoEmpresa[]>;
  listarPuntos(establecimientoId: string): Promise<readonly PuntoEmisionEmpresa[]>;
}

export interface RepositorioExcepciones {
  listar(ruc: string, usuarioId: string, consulta: ConsultaPagina): Promise<Pagina<Excepcion>>;
  guardar(ruc: string, usuarioId: string, permiso: string, efecto: EfectoPermiso): Promise<void>;
  quitar(ruc: string, usuarioId: string, permiso: string): Promise<void>;
}

/** Permisos del catálogo, para elegir uno al registrar una excepción. */
export interface RepositorioCatalogo {
  listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>>;
}

export const REPOSITORIO_MIEMBROS = new InjectionToken<RepositorioMiembros>('RepositorioMiembros');
export const REPOSITORIO_SEDES = new InjectionToken<RepositorioSedes>('RepositorioSedes');
export const REPOSITORIO_EXCEPCIONES = new InjectionToken<RepositorioExcepciones>('RepositorioExcepciones');
export const REPOSITORIO_CATALOGO = new InjectionToken<RepositorioCatalogo>('RepositorioCatalogo');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  /** RUC de la empresa que el usuario eligió en el shell, o null si no hay (o el micro corre solo). */
  obtenerEmpresaActiva(): Promise<string | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
