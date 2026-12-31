import type { InicioArrastre } from './interfaces/inicio-arrastre';
import type { Punto } from './interfaces/punto';

/** Clase del elemento desde el que se arrastra (la barra de título). */
export const ZONA_ARRASTRE = '.zona-arrastre';
/** Dentro de la barra, estos siguen haciendo lo suyo al pulsarlos. */
const CONTROLES = 'button, a, input, select, textarea, label';
const BOTON_PRINCIPAL = 0;
const SIN_DESPLAZAR: Punto = { x: 0, y: 0 };

function limitar(valor: number, extremo: number, otroExtremo: number): number {
  return Math.min(Math.max(valor, Math.min(extremo, otroExtremo)), Math.max(extremo, otroExtremo));
}

/**
 * Mueve una ventana con el puntero (ratón o dedo) desde su barra de título, sin dejar que salga de la pantalla. Se apoya
 * en la propiedad CSS `translate`, así no toca cómo el navegador centra el `<dialog>`.
 */
export class Arrastre {
  private desplazamiento: Punto = SIN_DESPLAZAR;
  private inicio: InicioArrastre | null = null;

  constructor(private readonly ventana: HTMLElement) {}

  iniciar(evento: PointerEvent): void {
    const pulsado = evento.target as Element;
    const zona = pulsado.closest(ZONA_ARRASTRE);
    if (evento.button !== BOTON_PRINCIPAL || zona === null || pulsado.closest(CONTROLES) !== null) {
      return;
    }
    evento.preventDefault(); // sin esto, arrastrar selecciona el texto del título
    // El puntero lo retiene la barra y no la ventana: si no, al soltar se tomaría como un clic fuera del diálogo.
    zona.setPointerCapture(evento.pointerId);
    const caja = this.ventana.getBoundingClientRect();
    const pantalla = this.ventana.ownerDocument.documentElement;
    const { x, y } = this.desplazamiento;
    this.inicio = {
      punteroId: evento.pointerId,
      puntero: { x: evento.clientX, y: evento.clientY },
      desplazamiento: this.desplazamiento,
      minimo: { x: x - caja.left, y: y - caja.top },
      maximo: { x: x + pantalla.clientWidth - caja.right, y: y + pantalla.clientHeight - caja.bottom },
    };
  }

  mover(evento: PointerEvent): void {
    const inicio = this.inicio;
    if (inicio === null || evento.pointerId !== inicio.punteroId) {
      return;
    }
    this.colocar({
      x: limitar(inicio.desplazamiento.x + evento.clientX - inicio.puntero.x, inicio.minimo.x, inicio.maximo.x),
      y: limitar(inicio.desplazamiento.y + evento.clientY - inicio.puntero.y, inicio.minimo.y, inicio.maximo.y),
    });
  }

  soltar(): void {
    this.inicio = null;
  }

  /** La ventana vuelve al centro: se usa al cerrarla, para que la siguiente vez abra donde siempre. */
  restablecer(): void {
    this.inicio = null;
    this.desplazamiento = SIN_DESPLAZAR;
    this.ventana.style.translate = '';
  }

  private colocar(desplazamiento: Punto): void {
    this.desplazamiento = desplazamiento;
    this.ventana.style.translate = `${desplazamiento.x}px ${desplazamiento.y}px`;
  }
}
