import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { Factura } from '../factura/factura';
import { GuiaRemision } from '../guia-remision/guia-remision';
import { LiquidacionCompra } from '../liquidacion-compra/liquidacion-compra';
import { Retencion } from '../retencion/retencion';
import { NotaCredito } from '../nota-credito/nota-credito';
import { NotaDebito } from '../nota-debito/nota-debito';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/emision-comprobantes/<pantalla>).
// Cada tipo de comprobante es una pantalla (factura, nota-credito...) con su propia estrategia de emisión; los que se parecen
// a la factura reutilizan sus componentes con una fachada que extiende la suya.
@Component({
  selector: 'micro-emision-comprobantes-raiz',
  imports: [Confirmacion, Factura, GuiaRemision, LiquidacionCompra, NotaCredito, NotaDebito, Retencion],
  providers: [FachadaFactura], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/emision-comprobantes.css',
})
export class Raiz {
  readonly path = input('');
}
