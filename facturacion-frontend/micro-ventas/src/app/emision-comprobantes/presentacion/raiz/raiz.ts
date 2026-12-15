import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { Factura } from '../factura/factura';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/emision-comprobantes/<pantalla>).
// Cada tipo de comprobante será una pantalla (factura, nota-credito...) con su propia estrategia de emisión.
@Component({
  selector: 'micro-emision-comprobantes-raiz',
  imports: [Confirmacion, Factura],
  providers: [FachadaFactura], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/emision-comprobantes.css',
})
export class Raiz {
  readonly path = input('');
}
