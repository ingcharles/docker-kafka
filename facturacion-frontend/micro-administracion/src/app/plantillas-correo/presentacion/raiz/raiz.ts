import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaPlantillas } from '../../aplicacion/fachada-plantillas/fachada-plantillas';
import { Plantillas } from '../plantillas/plantillas';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/plantillas-correo/<pantalla>).
// Hoy hay una sola pantalla; `path` queda para las que se agreguen.
@Component({
  selector: 'micro-plantillas-correo-raiz',
  imports: [Confirmacion, Plantillas],
  providers: [FachadaPlantillas], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/plantillas-correo.css',
})
export class Raiz {
  readonly path = input('');
}
