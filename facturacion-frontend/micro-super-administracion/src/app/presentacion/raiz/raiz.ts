import { Component, ViewEncapsulation, input } from '@angular/core';
import { Confirmacion } from '@facturacion-frontend/ui';
import { FachadaCatalogos } from '../../aplicacion/fachada-catalogos/fachada-catalogos';
import { FachadaEmpresas } from '../../aplicacion/fachada-empresas/fachada-empresas';
import { FachadaMenu } from '../../aplicacion/fachada-menu/fachada-menu';
import { FachadaRoles } from '../../aplicacion/fachada-roles/fachada-roles';
import { FachadaSuscripciones } from '../../aplicacion/fachada-suscripciones/fachada-suscripciones';
import { Catalogos } from '../catalogos/catalogos';
import { Empresas } from '../empresas/empresas';
import { Menu } from '../menu/menu';
import { Roles } from '../roles/roles';
import { Suscripciones } from '../suscripciones/suscripciones';

// Raíz del Web Component: elige la pantalla según el atributo "path" que pone el shell (/super-administracion/<pantalla>).
@Component({
  selector: 'micro-super-administracion-raiz',
  imports: [Confirmacion, Catalogos, Empresas, Menu, Roles, Suscripciones],
  providers: [FachadaCatalogos, FachadaEmpresas, FachadaMenu, FachadaRoles, FachadaSuscripciones], // un estado por instancia del micro
  encapsulation: ViewEncapsulation.ShadowDom, // estilos aislados del shell
  templateUrl: './raiz.html',
  styleUrl: '../../../estilos/general.css',
})
export class Raiz {
  readonly path = input('');
}
