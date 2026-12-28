import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { BusquedaFacturas } from '../../aplicacion/interfaces/busqueda-facturas';
import { convertirAFacturasEmitidas, elegirFiltroFactura } from '../../dominio/factura-emitida/factura-emitida';
import type { ComprobanteListado } from '../../dominio/factura-emitida/interfaces/comprobante-listado';
import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';
import { obtenerConfiguracion } from '../configuracion/configuracion';

/** Se piden algunas de más porque las no autorizadas se descartan aquí. */
const LIMITE_CONSULTA = 30;
const LIMITE_RESULTADOS = 10;

@Injectable()
export class BusquedaFacturasHttp implements BusquedaFacturas {
  private readonly http = inject(HttpClient);

  async buscar(texto: string): Promise<readonly FacturaEmitida[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const params = { ...elegirFiltroFactura(texto), tipo: 'FACTURA', page: 0, limit: LIMITE_CONSULTA };
    const pagina = await firstValueFrom(this.http.get<Pagina<ComprobanteListado>>(`${apiUrl}/comprobantes`, { params }));
    return convertirAFacturasEmitidas(pagina.items).slice(0, LIMITE_RESULTADOS);
  }
}
