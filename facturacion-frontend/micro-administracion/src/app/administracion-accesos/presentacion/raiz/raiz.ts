import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaUsuarios } from '../../aplicacion/fachada-usuarios/fachada-usuarios';
import { Usuarios } from '../usuarios/usuarios';

// Raíz del Web Component: muestra la pantalla de usuarios (/administracion-accesos/usuarios). Roles y menú, que son de toda la
// plataforma, están en el micro super-administracion.
@Component({
  selector: 'micro-administracion-accesos-raiz',
  imports: [Confirmacion, Usuarios],
  providers: [FachadaUsuarios], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../../estilos/administracion-accesos.css',
})
export class Raiz {
  readonly path = input('');
}
