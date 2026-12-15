import { Component, ViewEncapsulation, input } from '@angular/core';
import { Raiz as RaizConfiguracionEmpresa } from '../configuracion-empresa/presentacion/raiz/raiz';
import { Raiz as RaizPlantillasCorreo } from '../plantillas-correo/presentacion/raiz/raiz';
import { Raiz as RaizAdministracionAccesos } from '../administracion-accesos/presentacion/raiz/raiz';
import { Raiz as RaizCuentaUsuario } from '../cuenta-usuario/presentacion/raiz/raiz';

// Raíz del Web Component <micro-administracion>: el shell le dice qué módulo del menú abrió (atributo "modulo") y qué pantalla
// (atributo "path"); aquí solo se elige la raíz del módulo. El menú y los permisos no dependen de este archivo: salen de la base.
@Component({
  selector: 'micro-administracion-raiz',
  imports: [RaizConfiguracionEmpresa, RaizPlantillasCorreo, RaizAdministracionAccesos, RaizCuentaUsuario],
  encapsulation: ViewEncapsulation.ShadowDom,
  templateUrl: './raiz.html',
})
export class Raiz {
  readonly modulo = input('');
  readonly path = input('');
}
