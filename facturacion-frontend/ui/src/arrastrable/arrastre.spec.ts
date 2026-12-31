import { describe, expect, it, vi } from 'vitest';
import { Arrastre } from './arrastre';

/** Ventana de 400×200 centrada en una pantalla de 1000×600, sin DOM real. */
function armarVentana() {
  const style = { translate: '' };
  const ventana = {
    style,
    getBoundingClientRect: () => {
      const [x = 0, y = 0] = style.translate === '' ? [] : style.translate.split(' ').map((parte) => Number.parseFloat(parte));
      return { left: 300 + x, top: 200 + y, right: 700 + x, bottom: 400 + y };
    },
    ownerDocument: { documentElement: { clientWidth: 1000, clientHeight: 600 } },
  };
  return { style, arrastre: new Arrastre(ventana as unknown as HTMLElement) };
}

function armarPulsacion(clientX: number, clientY: number, opciones: { button?: number; enZona?: boolean; enControl?: boolean } = {}) {
  const { button = 0, enZona = true, enControl = false } = opciones;
  const zona = { setPointerCapture: vi.fn() };
  const target = { closest: (selector: string) => (selector === '.zona-arrastre' ? (enZona ? zona : null) : enControl ? {} : null) };
  return { zona, evento: { button, pointerId: 1, clientX, clientY, target, preventDefault: vi.fn() } as unknown as PointerEvent };
}

function armarMovimiento(clientX: number, clientY: number, pointerId = 1): PointerEvent {
  return { pointerId, clientX, clientY } as PointerEvent;
}

describe('Arrastre', () => {
  it('deberia mover la ventana lo mismo que el puntero y seguir desde donde quedo', () => {
    const { style, arrastre } = armarVentana();
    const { zona, evento } = armarPulsacion(500, 210);

    arrastre.iniciar(evento);
    arrastre.mover(armarMovimiento(550, 240));
    arrastre.soltar();
    arrastre.iniciar(armarPulsacion(550, 240).evento);
    arrastre.mover(armarMovimiento(540, 250));

    expect(zona.setPointerCapture).toHaveBeenCalledWith(1);
    expect(style.translate).toBe('40px 40px');
  });

  it('deberia no dejar que la ventana salga de la pantalla', () => {
    const { style, arrastre } = armarVentana();

    arrastre.iniciar(armarPulsacion(500, 210).evento);
    arrastre.mover(armarMovimiento(5000, -5000));

    expect(style.translate).toBe('300px -200px');
  });

  it('deberia ignorar otro boton del raton, lo que esta fuera de la barra y los controles de la barra', () => {
    const { style, arrastre } = armarVentana();

    for (const opciones of [{ button: 2 }, { enZona: false }, { enControl: true }]) {
      arrastre.iniciar(armarPulsacion(500, 210, opciones).evento);
      arrastre.mover(armarMovimiento(600, 300));
    }

    expect(style.translate).toBe('');
  });

  it('deberia dejar de moverse al soltar y no atender otro puntero', () => {
    const { style, arrastre } = armarVentana();

    arrastre.iniciar(armarPulsacion(500, 210).evento);
    arrastre.mover(armarMovimiento(600, 300, 2));
    arrastre.soltar();
    arrastre.mover(armarMovimiento(600, 300));

    expect(style.translate).toBe('');
  });

  it('deberia volver al centro al restablecer', () => {
    const { style, arrastre } = armarVentana();
    arrastre.iniciar(armarPulsacion(500, 210).evento);
    arrastre.mover(armarMovimiento(520, 230));

    arrastre.restablecer();

    expect(style.translate).toBe('');
  });
});
