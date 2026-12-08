// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad.
import { InjectionToken } from '@angular/core';
import type { Cliente } from '../dominio/cliente/cliente';
import type { EmpresaEmisora, Establecimiento, PuntoEmision, PuntoVenta } from '../dominio/emisor/emisor';
import type { ComprobanteEmitido, OpcionCatalogo } from '../dominio/emitido/emitido';
import type { BorradorFactura } from '../dominio/factura/factura';
import type { ItemVendible } from '../dominio/linea/linea';
import type { TarifaImpuesto } from '../dominio/tarifa/tarifa';

/** Empresa activa y sus puntos de venta activos (firma-electronica-service). */
export interface LecturaEmisor {
  obtenerEmpresa(): Promise<EmpresaEmisora | null>;
  listarEstablecimientos(empresaId: string): Promise<readonly Establecimiento[]>;
  listarPuntos(empresaId: string, establecimientoId: string): Promise<readonly PuntoEmision[]>;
}

/** Catálogos del SRI vigentes hoy (comprobantes-service). */
export interface CatalogosSri {
  listarTarifas(): Promise<readonly TarifaImpuesto[]>;
  listarFormasPago(): Promise<readonly OpcionCatalogo[]>;
  listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]>;
}

/** Ítems activos de inventario que coinciden con un texto (código o descripción). */
export interface BusquedaItems {
  buscar(texto: string): Promise<readonly ItemVendible[]>;
}

/** Clientes activos de la empresa que coinciden con un texto (identificación o razón social). */
export interface BusquedaClientes {
  buscar(texto: string): Promise<readonly Cliente[]>;
}

export interface SolicitudFactura {
  readonly emisor: EmpresaEmisora;
  readonly puntoVenta: PuntoVenta;
  readonly borrador: BorradorFactura;
}

/**
 * Emitir un tipo de comprobante. Cada tipo (factura, nota de crédito...) es una estrategia con su propio token: agregar
 * uno no toca a los demás. La clave de idempotencia evita duplicados si se reintenta tras un corte de red.
 */
export interface EmisionComprobante<S> {
  emitir(solicitud: S, claveIdempotencia: string): Promise<ComprobanteEmitido>;
}

export const LECTURA_EMISOR = new InjectionToken<LecturaEmisor>('LecturaEmisor');
export const CATALOGOS_SRI = new InjectionToken<CatalogosSri>('CatalogosSri');
export const BUSQUEDA_ITEMS = new InjectionToken<BusquedaItems>('BusquedaItems');
export const BUSQUEDA_CLIENTES = new InjectionToken<BusquedaClientes>('BusquedaClientes');
export const EMISION_FACTURA = new InjectionToken<EmisionComprobante<SolicitudFactura>>('EmisionFactura');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  /** Abre una pantalla de otro micro (p. ej. el detalle en consulta-comprobantes). */
  abrirEnModulo(modulo: string, ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
