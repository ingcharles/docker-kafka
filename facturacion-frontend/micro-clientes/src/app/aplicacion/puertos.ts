// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños: lectura y escritura separadas.
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type { Cliente, DatosCliente, FiltrosClientes } from '../dominio/cliente/cliente';

/** Clientes de la empresa activa (la del token). */
export interface LecturaClientes {
  listar(consulta: ConsultaPagina, filtros: FiltrosClientes): Promise<Pagina<Cliente>>;
}

export interface EscrituraClientes {
  crear(datos: DatosCliente): Promise<void>;
  /** La identificación no cambia: la API recibe el resto de los datos. */
  actualizar(id: string, datos: DatosCliente): Promise<void>;
  cambiarEstado(id: string, activo: boolean): Promise<void>;
}

/** Los tipos de identificación del catálogo de la base de datos (valor = código del SRI, texto = su nombre). */
export interface CatalogoTiposIdentificacion {
  listar(): Promise<readonly ElementoCatalogo[]>;
}

export const CATALOGO_TIPOS_IDENTIFICACION = new InjectionToken<CatalogoTiposIdentificacion>('CatalogoTiposIdentificacion');
export const LECTURA_CLIENTES = new InjectionToken<LecturaClientes>('LecturaClientes');
export const ESCRITURA_CLIENTES = new InjectionToken<EscrituraClientes>('EscrituraClientes');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
