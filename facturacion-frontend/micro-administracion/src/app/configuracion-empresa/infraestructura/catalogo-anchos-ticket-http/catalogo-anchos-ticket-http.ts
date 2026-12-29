import { Injectable } from '@angular/core';
import type { CatalogoAnchosTicket } from '../../aplicacion/interfaces/catalogo-anchos-ticket';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP de los anchos de papel del ticket.
@Injectable()
export class CatalogoAnchosTicketHttp extends CatalogoSriHttp implements CatalogoAnchosTicket {
  protected readonly catalogo = 'ancho_ticket';
}
