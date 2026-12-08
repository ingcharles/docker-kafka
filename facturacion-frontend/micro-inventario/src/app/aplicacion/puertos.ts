// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños: lectura y escritura separadas.
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, Pagina } from '@facturacion-frontend/comun';
import type { Categoria, DatosCategoria, FiltrosCategorias } from '../dominio/categoria/categoria';
import type { CambiosItem, DatosItem, FiltrosItems, Item } from '../dominio/item/item';
import type { DatosAjuste, DatosEntrada, FiltrosKardex, MovimientoKardex } from '../dominio/kardex/kardex';
import type { TarifaImpuesto } from '../dominio/tarifa/tarifa';

/** Ítems de la empresa activa (la del token). */
export interface LecturaItems {
  listar(consulta: ConsultaPagina, filtros: FiltrosItems): Promise<Pagina<Item>>;
}

export interface EscrituraItems {
  /** La API pide el RUC en el cuerpo y lo compara con el del token. */
  crear(ruc: string, datos: DatosItem): Promise<void>;
  actualizar(id: string, cambios: CambiosItem): Promise<void>;
}

export interface LecturaCategorias {
  listar(consulta: ConsultaPagina, filtros: FiltrosCategorias): Promise<Pagina<Categoria>>;
}

export interface EscrituraCategorias {
  crear(datos: DatosCategoria): Promise<void>;
  actualizar(id: string, datos: DatosCategoria): Promise<void>;
}

export interface LecturaKardex {
  listar(itemId: string, consulta: ConsultaPagina, filtros: FiltrosKardex): Promise<Pagina<MovimientoKardex>>;
}

export interface EscrituraKardex {
  registrarEntrada(itemId: string, datos: DatosEntrada): Promise<void>;
  registrarAjuste(itemId: string, datos: DatosAjuste): Promise<void>;
}

/** Tarifas vigentes del catálogo del SRI (servicio de comprobantes). */
export interface CatalogoTarifas {
  listarVigentes(): Promise<readonly TarifaImpuesto[]>;
}

/** RUC de la empresa activa que eligió el shell; null fuera del shell. */
export interface EmpresaActiva {
  obtenerRuc(): Promise<string | null>;
}

export const LECTURA_ITEMS = new InjectionToken<LecturaItems>('LecturaItems');
export const ESCRITURA_ITEMS = new InjectionToken<EscrituraItems>('EscrituraItems');
export const LECTURA_CATEGORIAS = new InjectionToken<LecturaCategorias>('LecturaCategorias');
export const ESCRITURA_CATEGORIAS = new InjectionToken<EscrituraCategorias>('EscrituraCategorias');
export const LECTURA_KARDEX = new InjectionToken<LecturaKardex>('LecturaKardex');
export const ESCRITURA_KARDEX = new InjectionToken<EscrituraKardex>('EscrituraKardex');
export const CATALOGO_TARIFAS = new InjectionToken<CatalogoTarifas>('CatalogoTarifas');
export const EMPRESA_ACTIVA = new InjectionToken<EmpresaActiva>('EmpresaActiva');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
