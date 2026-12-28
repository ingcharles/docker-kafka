// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad.
import { InjectionToken } from '@angular/core';
import type { LecturaEmisor } from './interfaces/lectura-emisor';
import type { CatalogosSri } from './interfaces/catalogos-sri';
import type { BusquedaItems } from './interfaces/busqueda-items';
import type { BusquedaClientes } from './interfaces/busqueda-clientes';
import type { SolicitudFactura } from './interfaces/solicitud-factura';
import type { SolicitudNotaCredito } from './interfaces/solicitud-nota-credito';
import type { SolicitudNotaDebito } from './interfaces/solicitud-nota-debito';
import type { SolicitudRetencion } from './interfaces/solicitud-retencion';
import type { SolicitudGuiaRemision } from './interfaces/solicitud-guia-remision';
import type { EmisionComprobante } from './interfaces/emision-comprobante';
import type { LecturaRide } from './interfaces/lectura-ride';
import type { BusquedaFacturas } from './interfaces/busqueda-facturas';
import type { ImpresionTicket } from './interfaces/impresion-ticket';
import type { Shell } from './interfaces/shell';

export const LECTURA_EMISOR = new InjectionToken<LecturaEmisor>('LecturaEmisor');
export const CATALOGOS_SRI = new InjectionToken<CatalogosSri>('CatalogosSri');
export const BUSQUEDA_ITEMS = new InjectionToken<BusquedaItems>('BusquedaItems');
export const BUSQUEDA_CLIENTES = new InjectionToken<BusquedaClientes>('BusquedaClientes');
export const EMISION_FACTURA = new InjectionToken<EmisionComprobante<SolicitudFactura>>('EmisionFactura');
export const EMISION_NOTA_CREDITO = new InjectionToken<EmisionComprobante<SolicitudNotaCredito>>('EmisionNotaCredito');
export const EMISION_LIQUIDACION_COMPRA = new InjectionToken<EmisionComprobante<SolicitudFactura>>('EmisionLiquidacionCompra');
export const EMISION_RETENCION = new InjectionToken<EmisionComprobante<SolicitudRetencion>>('EmisionRetencion');
export const EMISION_NOTA_DEBITO = new InjectionToken<EmisionComprobante<SolicitudNotaDebito>>('EmisionNotaDebito');
export const EMISION_GUIA_REMISION = new InjectionToken<EmisionComprobante<SolicitudGuiaRemision>>('EmisionGuiaRemision');

export const LECTURA_RIDE = new InjectionToken<LecturaRide>('LecturaRide');
export const BUSQUEDA_FACTURAS = new InjectionToken<BusquedaFacturas>('BusquedaFacturas');
export const IMPRESION_TICKET = new InjectionToken<ImpresionTicket>('ImpresionTicket');
export const SHELL = new InjectionToken<Shell>('Shell');
