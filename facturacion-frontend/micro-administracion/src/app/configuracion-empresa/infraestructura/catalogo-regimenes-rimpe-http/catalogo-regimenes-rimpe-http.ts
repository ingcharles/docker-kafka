import { Injectable } from '@angular/core';
import type { CatalogoRegimenesRimpe } from '../../aplicacion/interfaces/catalogo-regimenes-rimpe';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de regímenes RIMPE.
@Injectable()
export class CatalogoRegimenesRimpeHttp extends CatalogoSriHttp implements CatalogoRegimenesRimpe {
  protected readonly catalogo = 'regimen_rimpe';
}
