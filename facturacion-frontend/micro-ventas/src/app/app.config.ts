import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { type ApplicationConfig, ErrorHandler, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import {
  crearInterceptorAutenticacion,
  interceptorErrores,
  interceptorTrazas,
  ManejadorErrores,
  NOMBRE_MICRO,
} from '@facturacion-frontend/ui';
import { CATALOGO_TIPOS_IDENTIFICACION, ESCRITURA_CLIENTES, LECTURA_CLIENTES, SHELL as SHELL_CLIENTES } from './clientes/aplicacion/puertos';
import { CatalogoTiposIdentificacionHttp } from './clientes/infraestructura/catalogo-tipos-identificacion-http/catalogo-tipos-identificacion-http';
import { ShellNavegador as ShellNavegadorClientes } from './clientes/infraestructura/puente-shell/puente-shell';
import { RepositorioClientesHttp } from './clientes/infraestructura/repositorio-clientes-http/repositorio-clientes-http';
import { BUSQUEDA_CLIENTES, BUSQUEDA_FACTURAS, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, EMISION_GUIA_REMISION, EMISION_NOTA_CREDITO, EMISION_LIQUIDACION_COMPRA, EMISION_NOTA_DEBITO, EMISION_RETENCION, IMPRESION_TICKET, LECTURA_EMISOR, LECTURA_RIDE, SHELL as SHELL_EMISION_COMPROBANTES } from './emision-comprobantes/aplicacion/puertos';
import { BusquedaClientesHttp, BusquedaItemsHttp } from './emision-comprobantes/infraestructura/busqueda-http/busqueda-http';
import { CatalogosSriHttp } from './emision-comprobantes/infraestructura/catalogos-sri-http/catalogos-sri-http';
import { EmisionFacturaHttp } from './emision-comprobantes/infraestructura/emision-factura-http/emision-factura-http';
import { LecturaRideHttp } from './emision-comprobantes/infraestructura/lectura-ride-http/lectura-ride-http';
import { BusquedaFacturasHttp } from './emision-comprobantes/infraestructura/busqueda-facturas-http/busqueda-facturas-http';
import { ImpresionTicketHttp } from './emision-comprobantes/infraestructura/impresion-ticket-http/impresion-ticket-http';
import { EmisionGuiaRemisionHttp } from './emision-comprobantes/infraestructura/emision-guia-remision-http/emision-guia-remision-http';
import { EmisionLiquidacionCompraHttp } from './emision-comprobantes/infraestructura/emision-liquidacion-compra-http/emision-liquidacion-compra-http';
import { EmisionRetencionHttp } from './emision-comprobantes/infraestructura/emision-retencion-http/emision-retencion-http';
import { EmisionNotaCreditoHttp } from './emision-comprobantes/infraestructura/emision-nota-credito-http/emision-nota-credito-http';
import { EmisionNotaDebitoHttp } from './emision-comprobantes/infraestructura/emision-nota-debito-http/emision-nota-debito-http';
import { ShellNavegador as ShellNavegadorEmisionComprobantes } from './emision-comprobantes/infraestructura/puente-shell/puente-shell';
import { RepositorioEmisorHttp } from './emision-comprobantes/infraestructura/repositorio-emisor-http/repositorio-emisor-http';
import { CatalogoEstadosComprobanteHttp } from './consulta-comprobantes/infraestructura/catalogo-estados-comprobante-http/catalogo-estados-comprobante-http';
import { CatalogoAgrupacionesHttp } from './reportes/infraestructura/catalogo-agrupaciones-http/catalogo-agrupaciones-http';
import { CatalogosHistorialHttp } from './consulta-comprobantes/infraestructura/catalogos-historial-http/catalogos-historial-http';
import { ACCIONES_COMPROBANTE, CATALOGOS_HISTORIAL, CATALOGO_ESTADOS_COMPROBANTE, CATALOGO_TIPOS_COMPROBANTE as CATALOGO_TIPOS_COMPROBANTE_CONSULTA_COMPROBANTES, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES, LECTURA_HISTORIAL, SHELL as SHELL_CONSULTA_COMPROBANTES } from './consulta-comprobantes/aplicacion/puertos';
import { AccionesComprobanteHttp } from './consulta-comprobantes/infraestructura/acciones-comprobante-http/acciones-comprobante-http';
import { CatalogoTiposComprobanteHttp as CatalogoTiposComprobanteHttpConsultaComprobantes } from './consulta-comprobantes/infraestructura/catalogo-tipos-comprobante-http/catalogo-tipos-comprobante-http';
import { HistorialHttp } from './consulta-comprobantes/infraestructura/historial-http/historial-http';
import { ShellNavegador as ShellNavegadorConsultaComprobantes } from './consulta-comprobantes/infraestructura/puente-shell/puente-shell';
import { RepositorioComprobantesHttp } from './consulta-comprobantes/infraestructura/repositorio-comprobantes-http/repositorio-comprobantes-http';
import { CATALOGO_AGRUPACIONES, CATALOGO_TIPOS_COMPROBANTE as CATALOGO_TIPOS_COMPROBANTE_REPORTES, LECTURA_REPORTES, LECTURA_SEDES, LECTURA_TABLERO, SHELL as SHELL_REPORTES } from './reportes/aplicacion/puertos';
import { CatalogoTiposComprobanteHttp as CatalogoTiposComprobanteHttpReportes } from './reportes/infraestructura/catalogo-tipos-comprobante-http/catalogo-tipos-comprobante-http';
import { LecturaReportesHttp } from './reportes/infraestructura/lectura-reportes-http/lectura-reportes-http';
import { LecturaSedesHttp } from './reportes/infraestructura/lectura-sedes-http/lectura-sedes-http';
import { LecturaTableroHttp } from './reportes/infraestructura/lectura-tablero-http/lectura-tablero-http';
import { ShellNavegador as ShellNavegadorReportes } from './reportes/infraestructura/puente-shell/puente-shell';

const MICRO = 'ventas';

// Raíz de composición del micro: el único lugar que une cada puerto con su implementación. Cada módulo del menú que atiende
// el micro es un corte (src/app/<modulo>) con sus cuatro capas.
export const configuracionMicro: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch(), withInterceptors([interceptorTrazas, crearInterceptorAutenticacion('empresa'), interceptorErrores])),
    { provide: NOMBRE_MICRO, useValue: MICRO },
    { provide: ErrorHandler, useClass: ManejadorErrores },
    { provide: LOCALE_ID, useValue: 'es-EC' },
    // clientes
    RepositorioClientesHttp,
    { provide: LECTURA_CLIENTES, useExisting: RepositorioClientesHttp },
    { provide: ESCRITURA_CLIENTES, useExisting: RepositorioClientesHttp },
    { provide: CATALOGO_TIPOS_IDENTIFICACION, useClass: CatalogoTiposIdentificacionHttp },
    { provide: SHELL_CLIENTES, useClass: ShellNavegadorClientes },
    // emision-comprobantes
    { provide: LECTURA_EMISOR, useClass: RepositorioEmisorHttp },
    { provide: CATALOGOS_SRI, useClass: CatalogosSriHttp },
    { provide: BUSQUEDA_ITEMS, useClass: BusquedaItemsHttp },
    { provide: BUSQUEDA_CLIENTES, useClass: BusquedaClientesHttp },
    { provide: EMISION_FACTURA, useClass: EmisionFacturaHttp },
    { provide: LECTURA_RIDE, useClass: LecturaRideHttp },
    { provide: BUSQUEDA_FACTURAS, useClass: BusquedaFacturasHttp },
    { provide: IMPRESION_TICKET, useClass: ImpresionTicketHttp },
    { provide: EMISION_NOTA_CREDITO, useClass: EmisionNotaCreditoHttp },
    { provide: EMISION_NOTA_DEBITO, useClass: EmisionNotaDebitoHttp },
    { provide: EMISION_LIQUIDACION_COMPRA, useClass: EmisionLiquidacionCompraHttp },
    { provide: EMISION_RETENCION, useClass: EmisionRetencionHttp },
    { provide: EMISION_GUIA_REMISION, useClass: EmisionGuiaRemisionHttp },
    { provide: SHELL_EMISION_COMPROBANTES, useClass: ShellNavegadorEmisionComprobantes },
    // consulta-comprobantes
    RepositorioComprobantesHttp,
    { provide: LECTURA_COMPROBANTES, useExisting: RepositorioComprobantesHttp },
    { provide: DESCARGA_COMPROBANTES, useExisting: RepositorioComprobantesHttp },
    { provide: LECTURA_HISTORIAL, useClass: HistorialHttp },
    { provide: ACCIONES_COMPROBANTE, useClass: AccionesComprobanteHttp },
    { provide: CATALOGOS_HISTORIAL, useClass: CatalogosHistorialHttp },
    { provide: CATALOGO_ESTADOS_COMPROBANTE, useClass: CatalogoEstadosComprobanteHttp },
    { provide: CATALOGO_TIPOS_COMPROBANTE_CONSULTA_COMPROBANTES, useClass: CatalogoTiposComprobanteHttpConsultaComprobantes },
    { provide: SHELL_CONSULTA_COMPROBANTES, useClass: ShellNavegadorConsultaComprobantes },
    // reportes
    { provide: LECTURA_REPORTES, useClass: LecturaReportesHttp },
    { provide: LECTURA_SEDES, useClass: LecturaSedesHttp },
    { provide: LECTURA_TABLERO, useClass: LecturaTableroHttp },
    { provide: CATALOGO_AGRUPACIONES, useClass: CatalogoAgrupacionesHttp },
    { provide: CATALOGO_TIPOS_COMPROBANTE_REPORTES, useClass: CatalogoTiposComprobanteHttpReportes },
    { provide: SHELL_REPORTES, useClass: ShellNavegadorReportes },
  ],
};
