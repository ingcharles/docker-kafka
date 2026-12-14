// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { ColumnaCatalogo, FilaCatalogo, FiltroFilasCatalogo } from '../dominio/catalogos/catalogos';
import type {
  DatosModulo, DatosOpcion, FiltroModulos, FiltroPermisosDeRol, ModuloMenu, OpcionMenu, PermisoDeRol, Rol,
} from '../dominio/plataforma/plataforma';

/** Roles y los permisos que da cada uno. Cambiarlos lo permite la API solo a un super administrador. */
export interface RepositorioRoles {
  listarRoles(consulta: ConsultaPagina): Promise<Pagina<Rol>>;
  listarPermisosDeRol(rol: string, consulta: ConsultaPagina, filtros: FiltroPermisosDeRol): Promise<Pagina<PermisoDeRol>>;
  asignarPermiso(rol: string, permiso: string): Promise<void>;
  quitarPermiso(rol: string, permiso: string): Promise<void>;
}

/** Módulos del menú y sus pantallas (con icono). Cambiarlos lo permite la API solo a un super administrador. */
export interface RepositorioMenu {
  listarModulos(consulta: ConsultaPagina, filtros: FiltroModulos): Promise<Pagina<ModuloMenu>>;
  crearModulo(datos: DatosModulo): Promise<void>;
  actualizarModulo(codigo: string, datos: Omit<DatosModulo, 'codigo'>): Promise<void>;
  eliminarModulo(codigo: string): Promise<void>;
  listarOpciones(modulo: string, consulta: ConsultaPagina): Promise<Pagina<OpcionMenu>>;
  crearOpcion(modulo: string, datos: DatosOpcion): Promise<void>;
  actualizarOpcion(modulo: string, ruta: string, datos: Omit<DatosOpcion, 'ruta'>): Promise<void>;
  eliminarOpcion(modulo: string, ruta: string): Promise<void>;
}

/**
 * Catálogos del SRI de comprobantes-service. Leerlos usa el token de la empresa activa; cambiarlos exige el token de super
 * administrador de la plataforma (la API responde 403 a cualquier otro).
 */
export interface RepositorioCatalogosSri {
  listarCatalogos(): Promise<readonly string[]>;
  listarColumnas(catalogo: string): Promise<readonly ColumnaCatalogo[]>;
  listarFilas(catalogo: string, consulta: ConsultaPagina, filtros: FiltroFilasCatalogo): Promise<Pagina<FilaCatalogo>>;
  registrar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void>;
  actualizar(catalogo: string, cuerpo: Readonly<Record<string, unknown>>): Promise<void>;
  cambiarEstado(catalogo: string, claves: Readonly<Record<string, unknown>>, activo: boolean): Promise<void>;
}

export const REPOSITORIO_CATALOGOS_SRI = new InjectionToken<RepositorioCatalogosSri>('RepositorioCatalogosSri');

export const REPOSITORIO_ROLES = new InjectionToken<RepositorioRoles>('RepositorioRoles');
export const REPOSITORIO_MENU = new InjectionToken<RepositorioMenu>('RepositorioMenu');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
