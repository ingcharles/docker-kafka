import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaBodegas } from '../../aplicacion/fachada-bodegas/fachada-bodegas';
import { FachadaCategorias } from '../../aplicacion/fachada-categorias/fachada-categorias';
import { FachadaItems } from '../../aplicacion/fachada-items/fachada-items';
import { FachadaKardex } from '../../aplicacion/fachada-kardex/fachada-kardex';
import { Bodegas } from '../bodegas/bodegas';
import { Categorias } from '../categorias/categorias';
import { Items } from '../items/items';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/inventario/<pantalla>).
@Component({
  selector: 'micro-inventario-raiz',
  imports: [Bodegas, Categorias, Confirmacion, Items],
  providers: [FachadaItems, FachadaKardex, FachadaCategorias, FachadaBodegas], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
}
