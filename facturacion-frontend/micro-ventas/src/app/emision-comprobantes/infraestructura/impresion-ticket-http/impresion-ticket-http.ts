import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { CABECERA_ANCHO_TICKET, leerAnchoTicket } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { ImpresionTicket } from '../../aplicacion/interfaces/impresion-ticket';
import type { TicketImpreso } from '../../aplicacion/interfaces/ticket-impreso';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'comprobantes';
const FORMATO_TICKET = 'texto';

// Adaptador HTTP del ticket (comprobantes-service, GET /comprobantes/{id}/ticket): el servidor elige el ancho de la empresa.
@Injectable()
export class ImpresionTicketHttp implements ImpresionTicket {
  private readonly http = inject(HttpClient);

  async obtenerTexto(id: string): Promise<TicketImpreso> {
    const { apiUrl } = await obtenerConfiguracion();
    const respuesta = await firstValueFrom(
      this.http.get(`${apiUrl}/${RECURSO}/${encodeURIComponent(id)}/ticket`, { params: { formato: FORMATO_TICKET }, responseType: 'text', observe: 'response' }),
    );
    return { texto: respuesta.body ?? '', anchoMm: leerAnchoTicket(respuesta.headers.get(CABECERA_ANCHO_TICKET)) };
  }
}
