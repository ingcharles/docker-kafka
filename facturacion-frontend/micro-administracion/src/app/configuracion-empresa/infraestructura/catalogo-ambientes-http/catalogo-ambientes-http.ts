import { Injectable } from '@angular/core';
import type { CatalogoAmbientes } from '../../aplicacion/interfaces/catalogo-ambientes';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de ambientes del SRI.
@Injectable()
export class CatalogoAmbientesHttp extends CatalogoSriHttp implements CatalogoAmbientes {
  protected readonly catalogo = 'ambiente';
}
