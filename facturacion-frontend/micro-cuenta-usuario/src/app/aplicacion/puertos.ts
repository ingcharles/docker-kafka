// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type {
  ApiKey, ApiKeyCreada, CambioContrasena, EmpresaRol, FiltroApiKeys, NuevaApiKey, Perfil, PerfilEditable,
} from '../dominio/cuenta/cuenta';

/** Cada listado pide una página a la API: el servidor ordena, filtra y corta en la base de datos. */
export interface RepositorioEmpresas {
  listar(consulta: ConsultaPagina): Promise<Pagina<EmpresaRol>>;
  abandonar(ruc: string): Promise<void>;
}

export interface RepositorioApiKeys {
  listar(consulta: ConsultaPagina, filtros: FiltroApiKeys): Promise<Pagina<ApiKey>>;
  crear(datos: NuevaApiKey): Promise<ApiKeyCreada>;
  revocar(id: string): Promise<void>;
}

export interface RepositorioPerfil {
  obtener(): Promise<Perfil>;
  actualizar(datos: PerfilEditable): Promise<void>;
  cambiarContrasena(datos: CambioContrasena): Promise<void>;
}

export const REPOSITORIO_EMPRESAS = new InjectionToken<RepositorioEmpresas>('RepositorioEmpresas');
export const REPOSITORIO_API_KEYS = new InjectionToken<RepositorioApiKeys>('RepositorioApiKeys');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
  /** Avisa al shell que cambió el nombre de la persona, para que la barra superior lo muestre. */
  avisarPerfilActualizado(nombre: string): void;
}

export const REPOSITORIO_PERFIL = new InjectionToken<RepositorioPerfil>('RepositorioPerfil');

export const SHELL = new InjectionToken<Shell>('Shell');
