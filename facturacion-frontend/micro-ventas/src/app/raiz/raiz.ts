import { Component, ViewEncapsulation, input } from '@angular/core';
import { Raiz as RaizClientes } from '../clientes/presentacion/raiz/raiz';
import { Raiz as RaizEmisionComprobantes } from '../emision-comprobantes/presentacion/raiz/raiz';
import { Raiz as RaizConsultaComprobantes } from '../consulta-comprobantes/presentacion/raiz/raiz';
import { Raiz as RaizReportes } from '../reportes/presentacion/raiz/raiz';

// Raíz del Web Component <micro-ventas>: el shell le dice qué módulo del menú abrió (atributo "modulo") y qué pantalla
// (atributo "path"); aquí solo se elige la raíz del módulo. El menú y los permisos no dependen de este archivo: salen de la base.
@Component({
  selector: 'micro-ventas-raiz',
  imports: [RaizClientes, RaizEmisionComprobantes, RaizConsultaComprobantes, RaizReportes],
  encapsulation: ViewEncapsulation.ShadowDom,
  templateUrl: './raiz.html',
})
export class Raiz {
  readonly modulo = input('');
  readonly path = input('');
}
