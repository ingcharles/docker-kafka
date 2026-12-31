import { Component, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { SelectorPaginado, type OpcionSelector } from '@facturacion-frontend/ui';

const OPCIONES: OpcionSelector[] = [
  { valor: '1', texto: 'Primera' },
  { valor: '2', texto: 'Segunda' },
  { valor: '3', texto: 'Tercera' },
];

@Component({
  imports: [SelectorPaginado, ReactiveFormsModule],
  template: `<ui-selector-paginado identificador="prueba" etiqueta="Empresa" [opciones]="opciones" [hayMas]="hayMas()" [cargando]="cargando()" [error]="error()" [formControl]="control" (pedirMas)="pedidas = pedidas + 1" />`,
})
class Anfitrion {
  opciones = OPCIONES;
  readonly hayMas = signal(true);
  readonly cargando = signal(false);
  readonly error = signal<string | undefined>(undefined);
  pedidas = 0;
  readonly control = new FormControl('1', { nonNullable: true });
}

let fixture: ComponentFixture<Anfitrion>;

function elemento<T extends Element = HTMLElement>(selector: string): T | null {
  return (fixture.nativeElement as HTMLElement).querySelector<T>(selector);
}

function boton(): HTMLButtonElement {
  return elemento<HTMLButtonElement>('#sel-prueba')!;
}

function pulsar(tecla: string): void {
  boton().dispatchEvent(new KeyboardEvent('keydown', { key: tecla, bubbles: true }));
  fixture.detectChanges();
}

function abrir(): void {
  boton().click();
  fixture.detectChanges();
}

/** Como en los micros: el componente vive dentro de un Shadow DOM y los clics llegan al documento con otro `target`. */
function meterEnSombra(): HTMLElement {
  const anfitrion = document.body.appendChild(document.createElement('div'));
  anfitrion.attachShadow({ mode: 'open' }).append(fixture.nativeElement as HTMLElement);
  return anfitrion;
}

/** jsdom no dibuja: las medidas de la lista se fijan a mano. */
function desplazar(hasta: number): void {
  const lista = elemento('ul')!;
  Object.defineProperties(lista, {
    scrollHeight: { value: 400, configurable: true },
    clientHeight: { value: 200, configurable: true },
    scrollTop: { value: hasta, configurable: true },
  });
  lista.dispatchEvent(new Event('scroll'));
}

describe('SelectorPaginado', () => {
  beforeEach(() => {
    fixture = TestBed.createComponent(Anfitrion);
    fixture.detectChanges();
  });

  it('deberia mostrar la opcion elegida y la lista cerrada', () => {
    expect(boton().textContent).toContain('Primera');
    expect(boton().getAttribute('aria-expanded')).toBe('false');
    expect(elemento('ul')).toBeNull();
  });

  it('deberia mostrar el valor cuando su opcion aun no se ha cargado', () => {
    fixture.componentInstance.control.setValue('99');
    fixture.detectChanges();

    expect(boton().textContent).toContain('99');
  });

  it('deberia quedar abierta al pulsarla dentro de un Shadow DOM y cerrarse al pulsar fuera', () => {
    const anfitrion = meterEnSombra();

    abrir();
    const abierta = elemento('ul') !== null;
    document.body.click();
    fixture.detectChanges();

    expect(abierta).toBe(true);
    expect(elemento('ul')).toBeNull();
    anfitrion.remove();
  });

  it('deberia elegir una opcion con el raton y cerrar la lista', () => {
    abrir();

    elemento('#sel-prueba-opcion-1')!.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.control.value).toBe('2');
    expect(elemento('ul')).toBeNull();
  });

  it('deberia pedir mas al llegar al final de la lista y no antes', () => {
    abrir();

    desplazar(0);
    expect(fixture.componentInstance.pedidas).toBe(0);
    desplazar(190);
    expect(fixture.componentInstance.pedidas).toBe(1);
  });

  it('deberia no pedir mas mientras carga ni cuando no quedan', () => {
    abrir();

    fixture.componentInstance.cargando.set(true);
    fixture.detectChanges();
    desplazar(200);
    fixture.componentInstance.cargando.set(false);
    fixture.componentInstance.hayMas.set(false);
    fixture.detectChanges();
    desplazar(200);

    expect(fixture.componentInstance.pedidas).toBe(0);
    expect(elemento('.selector-paginado-mas')).toBeNull();
  });

  it('deberia reintentar solo con el boton despues de un error', () => {
    abrir();
    fixture.componentInstance.error.set('No se pudieron cargar.');
    fixture.detectChanges();

    desplazar(200);
    expect(fixture.componentInstance.pedidas).toBe(0);
    expect(elemento('[role="alert"]')!.textContent).toContain('No se pudieron cargar.');

    elemento<HTMLButtonElement>('.selector-paginado-mas')!.click();
    expect(fixture.componentInstance.pedidas).toBe(1);
  });

  it('deberia recorrer y elegir con el teclado, pidiendo mas al llegar a la ultima', () => {
    pulsar('ArrowDown');
    pulsar('ArrowDown');
    pulsar('ArrowDown');
    expect(boton().getAttribute('aria-activedescendant')).toBe('sel-prueba-opcion-2');
    expect(fixture.componentInstance.pedidas).toBe(1);

    pulsar('Enter');
    expect(fixture.componentInstance.control.value).toBe('3');
  });

  it('deberia cerrar con Escape sin cambiar el valor', () => {
    abrir();
    pulsar('ArrowDown');

    pulsar('Escape');

    expect(elemento('ul')).toBeNull();
    expect(fixture.componentInstance.control.value).toBe('1');
  });

  it('deberia cerrarse al pulsar fuera', () => {
    abrir();

    document.body.click();
    fixture.detectChanges();

    expect(elemento('ul')).toBeNull();
  });
});
