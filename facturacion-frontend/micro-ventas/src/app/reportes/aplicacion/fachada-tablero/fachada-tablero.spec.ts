import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { ERROR_ORDEN_FECHAS } from '../../dominio/reporte/reporte';
import { ShellEnMemoria, TableroEnMemoria } from '../dobles-en-memoria';
import { LECTURA_TABLERO, SHELL } from '../puertos';
import { FachadaTablero } from './fachada-tablero';

function crear(falla?: Error) {
  const lectura = new TableroEnMemoria(falla);
  const shell = new ShellEnMemoria();
  TestBed.configureTestingModule({
    providers: [FachadaTablero, { provide: LECTURA_TABLERO, useValue: lectura }, { provide: SHELL, useValue: shell }],
  });
  return { fachada: TestBed.inject(FachadaTablero), lectura, shell };
}

describe('FachadaTablero', () => {
  it('deberia traer los datos del periodo agrupados por dia', async () => {
    const { fachada, lectura } = crear();
    await fachada.consultar('2026-12-01', '2026-12-24');
    expect(lectura.consultas).toEqual([['2026-12-01', '2026-12-24', 'DIA']]);
    expect(fachada.datos()).not.toBeNull();
    expect(fachada.cargando()).toBe(false);
  });

  it('deberia no llamar a la API con las fechas al reves', async () => {
    const { fachada, lectura } = crear();
    await fachada.consultar('2026-12-24', '2026-12-01');
    expect(lectura.consultas).toEqual([]);
    expect(fachada.error()).toBe(ERROR_ORDEN_FECHAS);
  });

  it('deberia mostrar el error de la API y no dejar datos viejos', async () => {
    const { fachada } = crear(new Error('sin servicio'));
    await fachada.consultar('2026-12-01', '2026-12-24');
    expect(fachada.datos()).toBeNull();
    expect(fachada.error()).toBeTruthy();
  });

  it('deberia abrir el reporte completo por el shell', () => {
    const { fachada, shell } = crear();
    fachada.abrirReporte('ventas-por-cliente');
    expect(shell.navegaciones).toEqual(['ventas-por-cliente']);
  });
});
