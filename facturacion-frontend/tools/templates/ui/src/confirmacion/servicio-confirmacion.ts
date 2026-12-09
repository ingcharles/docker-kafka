import { Injectable, signal } from '@angular/core';

export interface OpcionesConfirmacion {
  mensaje: string;
  titulo?: string;
  etiquetaConfirmar?: string;
  etiquetaCancelar?: string;
  /** Acción destructiva (revocar, borrar, salir): el botón de confirmar se pinta de alerta y el foco queda en cancelar. */
  peligro?: boolean;
}

export interface SolicitudConfirmacion extends Required<OpcionesConfirmacion> {
  resolver: (aceptado: boolean) => void;
}

const TITULO_POR_DEFECTO = 'Confirmar';
const ETIQUETA_CONFIRMAR_POR_DEFECTO = 'Aceptar';
const ETIQUETA_CANCELAR_POR_DEFECTO = 'Cancelar';

/**
 * Reemplazo de `window.confirm`: `confirmar` abre el diálogo común (`<ui-confirmacion>`) y devuelve una promesa que se
 * cumple con `true` si el usuario acepta y con `false` si cancela, pulsa Escape o hace clic fuera.
 */
@Injectable({ providedIn: 'root' })
export class ServicioConfirmacion {
  readonly solicitud = signal<SolicitudConfirmacion | null>(null);

  confirmar(opciones: OpcionesConfirmacion): Promise<boolean> {
    this.responder(false); // una confirmación nueva cancela la que estuviera abierta
    return new Promise<boolean>((resolver) => {
      this.solicitud.set({
        titulo: TITULO_POR_DEFECTO,
        etiquetaConfirmar: ETIQUETA_CONFIRMAR_POR_DEFECTO,
        etiquetaCancelar: ETIQUETA_CANCELAR_POR_DEFECTO,
        peligro: false,
        ...opciones,
        resolver,
      });
    });
  }

  responder(aceptado: boolean): void {
    const actual = this.solicitud();
    if (actual === null) {
      return;
    }
    this.solicitud.set(null);
    actual.resolver(aceptado);
  }
}
