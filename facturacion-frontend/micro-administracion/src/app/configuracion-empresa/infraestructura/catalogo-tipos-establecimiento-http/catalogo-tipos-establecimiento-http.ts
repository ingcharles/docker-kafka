import { Injectable } from '@angular/core';
import type { CatalogoTiposEstablecimiento } from '../../aplicacion/interfaces/catalogo-tipos-establecimiento';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de tipos de establecimiento.
@Injectable()
export class CatalogoTiposEstablecimientoHttp extends CatalogoSriHttp implements CatalogoTiposEstablecimiento {
  protected readonly catalogo = 'tipo_establecimiento';
}
