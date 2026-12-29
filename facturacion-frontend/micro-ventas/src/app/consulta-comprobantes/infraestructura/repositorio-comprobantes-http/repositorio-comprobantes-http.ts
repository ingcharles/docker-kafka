import { HttpClient, type HttpResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CABECERA_ANCHO_TICKET, armarParametros, leerAnchoTicket, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { Archivo } from '../../aplicacion/interfaces/archivo';
import type { ArchivoTicket } from '../../aplicacion/interfaces/archivo-ticket';
import type { DescargaComprobantes } from '../../aplicacion/interfaces/descarga-comprobantes';
import type { LecturaComprobantes } from '../../aplicacion/interfaces/lectura-comprobantes';
import type { DetalleComprobante } from '../../dominio/comprobante/interfaces/detalle-comprobante';
import type { EtapaXml } from '../../dominio/comprobante/tipos/etapa-xml';
import type { FiltrosComprobantes } from '../../dominio/comprobante/interfaces/filtros-comprobantes';
import type { ResumenComprobante } from '../../dominio/comprobante/interfaces/resumen-comprobante';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import { obtenerONulo } from '../respuesta-ausente/respuesta-ausente';

const RECURSO = 'comprobantes';
const TIPO_XML = 'application/xml';
const TIPO_PDF = 'application/pdf';
const EXTENSION_XML = 'xml';
const EXTENSION_PDF = 'pdf';
const TIPO_TEXTO = 'text/plain';
const EXTENSION_TEXTO = 'txt';
const FORMATO_TICKET = 'texto';
/** filename="..." de Content-Disposition (expuesta por CORS). */
const NOMBRE_EN_CABECERA = /filename="?([^";]+)"?/;

function obtenerNombre(respuesta: HttpResponse<Blob>, porDefecto: string): string {
  return NOMBRE_EN_CABECERA.exec(respuesta.headers.get('Content-Disposition') ?? '')?.[1] ?? porDefecto;
}

// Adaptador HTTP de los comprobantes (comprobantes-service): listado, detalle y descargas.
@Injectable()
export class RepositorioComprobantesHttp implements LecturaComprobantes, DescargaComprobantes {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltrosComprobantes): Promise<Pagina<ResumenComprobante>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<ResumenComprobante>>(await this.base(), { params }));
  }

  async obtener(id: string): Promise<DetalleComprobante | null> {
    const ruta = await this.ruta(id);
    return obtenerONulo(() => firstValueFrom(this.http.get<DetalleComprobante>(ruta)));
  }

  async descargarXml(id: string, etapa: EtapaXml): Promise<Archivo> {
    return this.descargar(`${await this.ruta(id)}/xml`, { tipo: etapa }, TIPO_XML, `comprobante-${id}-${etapa}.${EXTENSION_XML}`);
  }

  async descargarRide(id: string): Promise<Archivo> {
    return this.descargar(`${await this.ruta(id)}/ride`, {}, TIPO_PDF, `comprobante-${id}.${EXTENSION_PDF}`);
  }

  async descargarTicket(id: string): Promise<ArchivoTicket> {
    const respuesta = await this.pedir(`${await this.ruta(id)}/ticket`, { formato: FORMATO_TICKET });
    const archivo = this.convertirEnArchivo(respuesta, TIPO_TEXTO, `ticket-${id}.${EXTENSION_TEXTO}`);
    return { ...archivo, anchoMm: leerAnchoTicket(respuesta.headers.get(CABECERA_ANCHO_TICKET)) };
  }

  private async descargar(ruta: string, params: Record<string, string>, tipo: string, nombre: string): Promise<Archivo> {
    return this.convertirEnArchivo(await this.pedir(ruta, params), tipo, nombre);
  }

  private pedir(ruta: string, params: Record<string, string>): Promise<HttpResponse<Blob>> {
    return firstValueFrom(this.http.get(ruta, { params, responseType: 'blob', observe: 'response' }));
  }

  private convertirEnArchivo(respuesta: HttpResponse<Blob>, tipo: string, nombre: string): Archivo {
    return { nombre: obtenerNombre(respuesta, nombre), tipo, contenido: respuesta.body ?? new Blob([]) };
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/${RECURSO}`;
  }

  private async ruta(id: string): Promise<string> {
    return `${await this.base()}/${encodeURIComponent(id)}`;
  }
}
