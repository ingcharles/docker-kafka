import { Component, ViewEncapsulation, computed, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaComprobantes } from '../../aplicacion/fachada-comprobantes/fachada-comprobantes';
import { FachadaDetalle } from '../../aplicacion/fachada-detalle/fachada-detalle';
import { Comprobantes } from '../comprobantes/comprobantes';
import { DetalleComprobante } from '../detalle-comprobante/detalle-comprobante';

/** comprobantes/<id> abre el detalle; cualquier otra ruta, el listado. */
const RUTA_DETALLE = /^comprobantes\/([\w-]+)$/;

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/consulta-comprobantes/<pantalla>).
@Component({
  selector: 'micro-consulta-comprobantes-raiz',
  imports: [Comprobantes, Confirmacion, DetalleComprobante],
  providers: [FachadaComprobantes, FachadaDetalle], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/consulta-comprobantes.css',
})
export class Raiz {
  readonly path = input('');
  protected readonly idDetalle = computed(() => RUTA_DETALLE.exec(this.path())?.[1] ?? null);
}
