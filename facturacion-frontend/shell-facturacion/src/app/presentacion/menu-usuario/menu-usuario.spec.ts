import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { EstadoShell } from '../../aplicacion/estado-shell/estado-shell';
import { MenuUsuario } from './menu-usuario';

describe('MenuUsuario', () => {
  const cerrarSesion = vi.fn();

  beforeEach(() => {
    cerrarSesion.mockClear();
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: EstadoShell, useValue: { cerrarSesion } }] });
  });

  function crear() {
    const fixture = TestBed.createComponent(MenuUsuario);
    fixture.componentRef.setInput('nombre', 'Ana Paz');
    fixture.componentRef.setInput('inicial', 'A');
    fixture.componentRef.setInput('rutaPerfil', '/perfil');
    fixture.detectChanges();
    const raiz = fixture.nativeElement as HTMLElement;
    const pulsar = (selector: string) => {
      raiz.querySelector<HTMLElement>(selector)?.click();
      fixture.detectChanges();
    };
    const estaAbierto = () => raiz.querySelector('.disparador-usuario')?.getAttribute('aria-expanded') === 'true';
    return { fixture, raiz, pulsar, estaAbierto };
  }

  it('deberia abrirse con el avatar y seguir abierto al cambiar el tema', () => {
    const { pulsar, estaAbierto, raiz } = crear();

    pulsar('.disparador-usuario');
    pulsar('.theme-btn');

    expect(estaAbierto()).toBe(true);
    expect(raiz.querySelector('.theme-btn .valor-actual')?.textContent).toBe('Oscuro');
  });

  it('deberia cerrarse con un clic fuera o con Escape', () => {
    const { fixture, pulsar, estaAbierto } = crear();

    pulsar('.disparador-usuario');
    document.body.click();
    fixture.detectChanges();
    expect(estaAbierto()).toBe(false);

    pulsar('.disparador-usuario');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(estaAbierto()).toBe(false);
  });

  it('deberia cerrar la sesion con Salir', () => {
    const { pulsar, estaAbierto } = crear();

    pulsar('.disparador-usuario');
    pulsar('.logout-btn');

    expect(cerrarSesion).toHaveBeenCalledOnce();
    expect(estaAbierto()).toBe(false);
  });
});
