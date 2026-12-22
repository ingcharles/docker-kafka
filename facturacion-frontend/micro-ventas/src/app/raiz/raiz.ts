import { Component, ViewEncapsulation, computed, input } from '@angular/core';
import { Raiz as RaizClientes } from '../clientes/presentacion/raiz/raiz';
import { Raiz as RaizEmisionComprobantes } from '../emision-comprobantes/presentacion/raiz/raiz';
import { Raiz as RaizConsultaComprobantes } from '../consulta-comprobantes/presentacion/raiz/raiz';
import { Raiz as RaizReportes } from '../reportes/presentacion/raiz/raiz';

// Los reportes se reparten en tres módulos con permisos propios; todos los dibuja el mismo corte y la pantalla (path) dice cuál.
const MODULOS_REPORTES: readonly string[] = ['reportes-ventas', 'reportes-tributarios', 'reportes-inventario'];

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
  protected readonly esReportes = computed(() => MODULOS_REPORTES.includes(this.modulo()));
}
