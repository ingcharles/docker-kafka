// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad.
import { InjectionToken } from '@angular/core';
import type { LecturaEmisor } from './interfaces/lectura-emisor';
import type { CatalogosSri } from './interfaces/catalogos-sri';
import type { BusquedaItems } from './interfaces/busqueda-items';
import type { BusquedaClientes } from './interfaces/busqueda-clientes';
import type { SolicitudFactura } from './interfaces/solicitud-factura';
import type { EmisionComprobante } from './interfaces/emision-comprobante';
import type { Shell } from './interfaces/shell';

export const LECTURA_EMISOR = new InjectionToken<LecturaEmisor>('LecturaEmisor');
export const CATALOGOS_SRI = new InjectionToken<CatalogosSri>('CatalogosSri');
export const BUSQUEDA_ITEMS = new InjectionToken<BusquedaItems>('BusquedaItems');
export const BUSQUEDA_CLIENTES = new InjectionToken<BusquedaClientes>('BusquedaClientes');
export const EMISION_FACTURA = new InjectionToken<EmisionComprobante<SolicitudFactura>>('EmisionFactura');

export const SHELL = new InjectionToken<Shell>('Shell');
