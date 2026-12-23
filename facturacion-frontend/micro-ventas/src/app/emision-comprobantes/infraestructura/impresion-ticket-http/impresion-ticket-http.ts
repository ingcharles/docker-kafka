import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { ImpresionTicket } from '../../aplicacion/interfaces/impresion-ticket';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'comprobantes';
const FORMATO_TICKET = 'texto';

// Adaptador HTTP del ticket (comprobantes-service, GET /comprobantes/{id}/ticket).
@Injectable()
export class ImpresionTicketHttp implements ImpresionTicket {
  private readonly http = inject(HttpClient);

  async obtenerTexto(id: string, anchoMm: number): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    const params = { formato: FORMATO_TICKET, ancho: String(anchoMm) };
    return firstValueFrom(this.http.get(`${apiUrl}/${RECURSO}/${encodeURIComponent(id)}/ticket`, { params, responseType: 'text' }));
  }
}
