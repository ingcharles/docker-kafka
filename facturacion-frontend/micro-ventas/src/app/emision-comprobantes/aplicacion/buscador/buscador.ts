import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { signal } from '@angular/core';

/** Estado de un buscador en pantalla: lo encontrado y el aviso cuando no hay nada o la consulta falla. */
export class Buscador<T> {
  readonly encontrados = signal<readonly T[]>([]);
  readonly aviso = signal('');
  readonly fallo = signal(false);

  async buscar(texto: string, consultar: (limpio: string) => Promise<readonly T[]>, sinResultados: string): Promise<void> {
    this.limpiar();
    const limpio = texto.trim();
    if (!limpio) {
      return;
    }
    try {
      const encontrados = await consultar(limpio);
      this.encontrados.set(encontrados);
      this.aviso.set(encontrados.length === 0 ? sinResultados : '');
    } catch (error) {
      this.fallo.set(true);
      this.aviso.set(obtenerMensajeDeError(error));
    }
  }

  limpiar(): void {
    this.encontrados.set([]);
    this.aviso.set('');
    this.fallo.set(false);
  }
}
