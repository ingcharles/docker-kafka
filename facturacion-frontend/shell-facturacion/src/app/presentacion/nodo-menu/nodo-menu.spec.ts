import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import type { OpcionMenu } from '../../dominio/menu/interfaces/opcion-menu';
import { NodoMenu } from './nodo-menu';

const PANTALLA: OpcionMenu = { codigo: 'catalogos.plan', etiqueta: 'Planes', icono: 'factura', ruta: 'plan', opciones: [] };
const SUBMENU: OpcionMenu = { codigo: 'catalogos', etiqueta: 'Catálogos del SRI', icono: 'catalogo', opciones: [PANTALLA] };
const RAIZ: OpcionMenu = { codigo: 'plataforma', etiqueta: 'Plataforma', opciones: [SUBMENU] };

function pintar(carpeta: OpcionMenu): HTMLElement {
  TestBed.configureTestingModule({ providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(NodoMenu);
  fixture.componentRef.setInput('carpeta', carpeta);
  fixture.componentRef.setInput('raiz', RAIZ);
  fixture.componentRef.setInput('expandidos', new Set<string>());
  fixture.componentRef.setInput('activas', new Set<string>());
  fixture.detectChanges();
  return fixture.nativeElement as HTMLElement;
}

describe('NodoMenu', () => {
  it('deberia mostrar el icono tambien en un submenu con hijos', () => {
    const boton = pintar(RAIZ).querySelector('button.nav-submenu-btn');

    expect(boton?.textContent).toContain('Catálogos del SRI');
    expect(boton?.querySelector('ui-icono')).not.toBeNull();
  });

  it('deberia no dejar hueco de icono en un submenu que no lo tiene', () => {
    const boton = pintar({ ...RAIZ, opciones: [{ ...SUBMENU, icono: undefined }] }).querySelector('button.nav-submenu-btn');

    expect(boton?.querySelector('ui-icono')).toBeNull();
  });
});
