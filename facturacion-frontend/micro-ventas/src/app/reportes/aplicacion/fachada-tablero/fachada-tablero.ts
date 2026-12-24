import { Injectable, inject, signal } from '@angular/core';
import { obtenerHoyEcuador, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { armarFiltrosIniciales, validarFiltros } from '../../dominio/reporte/reporte';
import type { Tablero } from '../../dominio/tablero/interfaces/tablero';
import { elegirAgrupacion } from '../../dominio/tablero/tablero';
import { LECTURA_TABLERO, SHELL } from '../puertos';

const SOLO_RANGO = { usaRango: true, usaSede: false } as const;

// Caso de uso "ver el tablero de decisiones": cómo va el negocio en un período. Abre con lo que va del mes.
@Injectable()
export class FachadaTablero {
  private readonly lectura = inject(LECTURA_TABLERO);
  private readonly shell = inject(SHELL);

  readonly inicio = armarFiltrosIniciales(obtenerHoyEcuador());
  readonly datos = signal<Tablero | null>(null);
  readonly cargando = signal(false);
  readonly error = signal<string | undefined>(undefined);

  async consultar(desde: string, hasta: string): Promise<void> {
    const errores = validarFiltros(SOLO_RANGO, { ...this.inicio, desde, hasta });
    if (errores.length > 0) {
      this.error.set(errores.join(' '));
      return;
    }
    this.error.set(undefined);
    this.cargando.set(true);
    try {
      this.datos.set(await this.lectura.obtener(desde, hasta, elegirAgrupacion(desde, hasta)));
    } catch (error) {
      this.datos.set(null);
      this.error.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  abrirReporte(reporte: string): void {
    this.shell.navegar(reporte);
  }
}
