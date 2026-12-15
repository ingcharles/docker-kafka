import { Injectable } from '@angular/core';
import type { AlmacenToken } from '../../aplicacion/interfaces/almacen-token';

const CLAVE = 'mfe-token';

// El token vive solo en el shell, en sessionStorage (se borra al cerrar la pestaña).
// Riesgo asumido: un script de la página podría leerlo; se mitiga con CSP y tokens de vida corta.
@Injectable()
export class AlmacenTokenNavegador implements AlmacenToken {
  private token: string | null = this.leerDelNavegador();

  leer(): string | null {
    return this.token;
  }

  guardar(token: string): void {
    this.token = token;
    try {
      sessionStorage.setItem(CLAVE, token);
    } catch {
      // modo privado: el token queda solo en memoria
    }
  }

  borrar(): void {
    this.token = null;
    try {
      sessionStorage.removeItem(CLAVE);
    } catch {
      // modo privado
    }
  }

  private leerDelNavegador(): string | null {
    try {
      return sessionStorage.getItem(CLAVE);
    } catch {
      return null;
    }
  }
}
