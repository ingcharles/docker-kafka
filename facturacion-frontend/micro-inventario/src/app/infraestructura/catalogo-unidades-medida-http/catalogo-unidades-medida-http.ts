import { Injectable } from '@angular/core';
import type { CatalogoUnidadesMedida } from '../../aplicacion/interfaces/catalogo-unidades-medida';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de unidades de medida.
@Injectable()
export class CatalogoUnidadesMedidaHttp extends CatalogoSriHttp implements CatalogoUnidadesMedida {
  protected readonly catalogo = 'unidad_medida';
}
