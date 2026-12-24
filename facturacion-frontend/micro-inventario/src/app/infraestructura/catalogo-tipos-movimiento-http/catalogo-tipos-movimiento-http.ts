import { Injectable } from '@angular/core';
import type { CatalogoTiposMovimiento } from '../../aplicacion/interfaces/catalogo-tipos-movimiento';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de tipos de movimiento del kárdex.
@Injectable()
export class CatalogoTiposMovimientoHttp extends CatalogoSriHttp implements CatalogoTiposMovimiento {
  protected readonly catalogo = 'tipo_movimiento';
}
