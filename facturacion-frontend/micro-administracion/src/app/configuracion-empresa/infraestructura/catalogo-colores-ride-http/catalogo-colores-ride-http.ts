import { Injectable } from '@angular/core';
import type { CatalogoColoresRide } from '../../aplicacion/interfaces/catalogo-colores-ride';
import { CatalogoSriHttp } from '../catalogo-sri-http/catalogo-sri-http';

// Adaptador HTTP de los colores del RIDE: el mismo catálogo que el de la interfaz, pero el valor es el tono.
@Injectable()
export class CatalogoColoresRideHttp extends CatalogoSriHttp implements CatalogoColoresRide {
  protected readonly catalogo = 'color_interfaz';
  protected override readonly columnaValor = 'hex';
}
