import { Injectable } from '@angular/core';
import type { CatalogoColoresInterfaz } from '../../aplicacion/interfaces/catalogo-colores-interfaz';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP del catálogo de colores de la interfaz.
@Injectable()
export class CatalogoColoresInterfazHttp extends CatalogoSriHttp implements CatalogoColoresInterfaz {
  protected readonly catalogo = 'color_interfaz';
}
