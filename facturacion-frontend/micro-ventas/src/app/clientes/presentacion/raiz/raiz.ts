import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaClientes } from '../../aplicacion/fachada-clientes/fachada-clientes';
import { Clientes } from '../clientes/clientes';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/clientes/<pantalla>).
@Component({
  selector: 'micro-clientes-raiz',
  imports: [Clientes, Confirmacion],
  providers: [FachadaClientes], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/clientes.css',
})
export class Raiz {
  readonly path = input('');
}
