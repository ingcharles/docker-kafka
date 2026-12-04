import { Component, ViewEncapsulation, input } from '@angular/core';
import { FachadaRegistros } from '../aplicacion/fachada-registros';
import { ListadoRegistros } from './listado-registros';
import { NuevoRegistro } from './nuevo-registro';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/__NAME__/<pantalla>).
@Component({
  selector: '__TAG__-raiz',
  imports: [ListadoRegistros, NuevoRegistro],
  providers: [FachadaRegistros], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: './raiz.css',
})
export class Raiz {
  readonly path = input('');
}
