import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { BusquedaFacturas } from '../../aplicacion/interfaces/busqueda-facturas';
import { convertirAFacturasEmitidas, elegirFiltrosFactura } from '../../dominio/factura-emitida/factura-emitida';
import type { ComprobanteListado } from '../../dominio/factura-emitida/interfaces/comprobante-listado';
import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';
import type { LineaFacturada } from '../../dominio/factura-emitida/interfaces/linea-facturada';
import { obtenerConfiguracion } from '../configuracion/configuracion';

/** Se piden algunas de más porque las no autorizadas se descartan aquí. */
const LIMITE_CONSULTA = 30;
const LIMITE_RESULTADOS = 10;

@Injectable()
export class BusquedaFacturasHttp implements BusquedaFacturas {
  private readonly http = inject(HttpClient);

  async buscar(texto: string): Promise<readonly FacturaEmitida[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const paginas = await Promise.all(
      elegirFiltrosFactura(texto).map((filtro) =>
        firstValueFrom(this.http.get<Pagina<ComprobanteListado>>(`${apiUrl}/comprobantes`, { params: { ...filtro, tipo: 'FACTURA', page: 0, limit: LIMITE_CONSULTA } })),
      ),
    );
    // Una factura puede salir por las dos consultas: queda una vez.
    const filas = new Map(paginas.flatMap((pagina) => pagina.items).map((fila) => [fila.id, fila]));
    return convertirAFacturasEmitidas([...filas.values()]).slice(0, LIMITE_RESULTADOS);
  }

  async obtenerLineas(id: string): Promise<readonly LineaFacturada[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const factura = await firstValueFrom(this.http.get<{ detalles?: readonly LineaFacturada[] }>(`${apiUrl}/comprobantes/${encodeURIComponent(id)}`));
    return factura.detalles ?? [];
  }
}
