import { describe, expect, it } from 'vitest';
import { formatearDinero } from '@facturacion-frontend/comun';
import { REPORTES, buscarReporte } from '../catalogo-reportes/catalogo-reportes';
import { formatearCelda, SIN_DATO } from './formato-celda';
import { armarFiltrosIniciales, armarParametrosApi, esColumnaNumerica, validarFiltros, ERROR_FECHAS, ERROR_ORDEN_FECHAS, ERROR_PUNTO_SIN_ESTABLECIMIENTO, ERROR_RANGO_LARGO, ERROR_SEDE } from './reporte';
import type { FiltrosReporte } from './interfaces/filtros-reporte';

const VENTAS = buscarReporte('ventas')!;
const VALORACION = buscarReporte('valoracion')!;
const IMPUESTOS = buscarReporte('impuestos')!;
const FILTROS: FiltrosReporte = { desde: '2026-12-01', hasta: '2026-12-31', agrupar: 'MES', tipo: '', establecimiento: '', puntoEmision: '' };

describe('esColumnaNumerica', () => {
  it('deberia alinear a la derecha cantidades, dinero y porcentajes, pero no textos ni fechas', () => {
    const numericas = (['entero', 'cantidad', 'dinero', 'porcentaje', 'texto', 'fechaHora'] as const).filter((formato) => esColumnaNumerica({ formato }));

    expect(numericas).toEqual(['entero', 'cantidad', 'dinero', 'porcentaje']);
  });
});

describe('armarFiltrosIniciales', () => {
  it('deberia abrir del primer dia del mes a hoy, por dia', () => {
    expect(armarFiltrosIniciales('2026-12-09')).toEqual({ desde: '2026-12-01', hasta: '2026-12-09', agrupar: 'DIA', tipo: 'FACTURA', establecimiento: '', puntoEmision: '' });
  });
});

describe('validarFiltros', () => {
  it('deberia aceptar un rango valido', () => {
    expect(validarFiltros(VENTAS, FILTROS)).toEqual([]);
  });

  it('deberia pedir las dos fechas', () => {
    expect(validarFiltros(VENTAS, { ...FILTROS, desde: '' })).toEqual([ERROR_FECHAS]);
  });

  it('deberia rechazar un hasta anterior al desde', () => {
    expect(validarFiltros(VENTAS, { ...FILTROS, desde: '2026-12-10', hasta: '2026-12-09' })).toEqual([ERROR_ORDEN_FECHAS]);
  });

  it('deberia aceptar 366 dias y rechazar 367', () => {
    expect(validarFiltros(VENTAS, { ...FILTROS, desde: '2026-01-01', hasta: '2027-01-01' })).toEqual([]);
    expect(validarFiltros(VENTAS, { ...FILTROS, desde: '2026-01-01', hasta: '2027-01-02' })).toEqual([ERROR_RANGO_LARGO]);
  });

  it('deberia ignorar las fechas en un reporte que no las usa', () => {
    expect(validarFiltros(VALORACION, { ...FILTROS, desde: '', hasta: '' })).toEqual([]);
  });

  it('deberia exigir codigos de 3 digitos y el establecimiento antes del punto', () => {
    expect(validarFiltros(IMPUESTOS, { ...FILTROS, establecimiento: '1' })).toEqual([ERROR_SEDE]);
    expect(validarFiltros(IMPUESTOS, { ...FILTROS, puntoEmision: '002' })).toEqual([ERROR_PUNTO_SIN_ESTABLECIMIENTO]);
    expect(validarFiltros(IMPUESTOS, { ...FILTROS, establecimiento: '001', puntoEmision: '002' })).toEqual([]);
  });
});

describe('armarParametrosApi', () => {
  it('deberia enviar solo lo que el reporte usa y tiene valor', () => {
    expect(armarParametrosApi(VENTAS, FILTROS)).toEqual({ desde: '2026-12-01', hasta: '2026-12-31', agrupar: 'MES' });
    expect(armarParametrosApi(VENTAS, { ...FILTROS, tipo: 'NOTA_CREDITO', establecimiento: '001', puntoEmision: '002' })).toEqual({
      desde: '2026-12-01', hasta: '2026-12-31', agrupar: 'MES', tipo: 'NOTA_CREDITO', establecimiento: '001', puntoEmision: '002',
    });
    expect(armarParametrosApi(IMPUESTOS, FILTROS)).toEqual({ desde: '2026-12-01', hasta: '2026-12-31' });
    expect(armarParametrosApi(VALORACION, FILTROS)).toEqual({});
  });

  it('deberia no enviar el punto de emision sin establecimiento', () => {
    expect(armarParametrosApi(IMPUESTOS, { ...FILTROS, puntoEmision: '002' })).toEqual({ desde: '2026-12-01', hasta: '2026-12-31' });
  });
});

describe('catalogo de reportes', () => {
  it('deberia tener ids unicos, rutas bajo /reportes y columnas', () => {
    expect(new Set(REPORTES.map((reporte) => reporte.id)).size).toBe(REPORTES.length);
    for (const reporte of REPORTES) {
      expect(reporte.ruta).toBe(`/reportes/${reporte.id}`);
      expect(reporte.columnas.length).toBeGreaterThan(0);
    }
  });

  it('deberia no encontrar un reporte que no existe', () => {
    expect(buscarReporte('inexistente')).toBeUndefined();
  });
});

describe('formatearCelda', () => {
  it('deberia mostrar lo que no viene como raya', () => {
    expect(formatearCelda(null, 'texto')).toBe(SIN_DATO);
    expect(formatearCelda(undefined, 'dinero')).toBe(SIN_DATO);
    expect(formatearCelda('', 'texto')).toBe(SIN_DATO);
  });

  it('deberia dar formato segun la columna', () => {
    expect(formatearCelda(12.5, 'dinero')).toBe(formatearDinero(12.5));
    expect(formatearCelda(15, 'porcentaje')).toBe('15 %');
    expect(formatearCelda(7, 'entero')).toBe('7');
    expect(formatearCelda('ana', 'texto')).toBe('ana');
  });
});
