// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type {
  DatosModulo, DatosOpcion, EfectoPermiso, Excepcion, FiltroMiembros, FiltroModulos, FiltroPermisosDeRol, Miembro, ModuloMenu,
  NuevoMiembro, OpcionMenu, Permiso, PermisoDeRol, Rol,
} from '../dominio/accesos/accesos';

/** Cada listado pide una página a la API: el servidor ordena, filtra y corta en la base de datos. */
export interface RepositorioMiembros {
  listar(ruc: string, consulta: ConsultaPagina, filtros: FiltroMiembros): Promise<Pagina<Miembro>>;
  agregar(ruc: string, datos: NuevoMiembro): Promise<void>;
  cambiarRol(ruc: string, usuarioId: string, rol: string): Promise<void>;
  revocar(ruc: string, usuarioId: string): Promise<void>;
}

export interface RepositorioExcepciones {
  listar(ruc: string, usuarioId: string, consulta: ConsultaPagina): Promise<Pagina<Excepcion>>;
  guardar(ruc: string, usuarioId: string, permiso: string, efecto: EfectoPermiso): Promise<void>;
  quitar(ruc: string, usuarioId: string, permiso: string): Promise<void>;
}

export interface RepositorioCatalogo {
  listarRoles(consulta: ConsultaPagina): Promise<Pagina<Rol>>;
  listarPermisos(consulta: ConsultaPagina): Promise<Pagina<Permiso>>;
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

export const REPOSITORIO_MIEMBROS = new InjectionToken<RepositorioMiembros>('RepositorioMiembros');
export const REPOSITORIO_EXCEPCIONES = new InjectionToken<RepositorioExcepciones>('RepositorioExcepciones');
export const REPOSITORIO_CATALOGO = new InjectionToken<RepositorioCatalogo>('RepositorioCatalogo');
export const REPOSITORIO_MENU = new InjectionToken<RepositorioMenu>('RepositorioMenu');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  /** RUC de la empresa que el usuario eligió en el shell, o null si no hay (o el micro corre solo). */
  obtenerEmpresaActiva(): Promise<string | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
