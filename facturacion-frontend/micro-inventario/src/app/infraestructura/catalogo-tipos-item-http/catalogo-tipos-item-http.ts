import { Injectable } from '@angular/core';
import type { CatalogoTiposItem } from '../../aplicacion/interfaces/catalogo-tipos-item';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de tipos de ítem.
@Injectable()
export class CatalogoTiposItemHttp extends CatalogoSriHttp implements CatalogoTiposItem {
  protected readonly catalogo = 'tipo_item';
}
