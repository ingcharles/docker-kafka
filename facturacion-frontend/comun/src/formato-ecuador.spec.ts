import { describe, expect, it } from 'vitest';
import { formatearDinero, formatearFecha, formatearFechaHora, obtenerHoyEcuador, redondearDinero } from './formato-ecuador';

describe('formato de Ecuador', () => {
  it('deberia mostrar la fecha en hora de Ecuador y no la del navegador', () => {
    // 03:00 UTC del 9 de diciembre son las 22:00 del 8 en Guayaquil (UTC-5).
    expect(formatearFecha('2026-12-09T03:00:00Z')).toContain('8');
    expect(formatearFechaHora('2026-12-09T03:00:00Z')).toContain('22:00');
  });

  it('deberia devolver texto vacio sin fecha o con una invalida', () => {
    expect(formatearFecha(null)).toBe('');
    expect(formatearFecha(undefined)).toBe('');
    expect(formatearFechaHora('')).toBe('');
    expect(formatearFecha('no-es-fecha')).toBe('');
    expect(formatearFecha(new Date('2026-01-15T12:00:00Z'))).toContain('2026');
  });

  it('deberia mostrar dolares con dos decimales', () => {
    const texto = formatearDinero(11.5);
    expect(texto).toContain('11,50');
    expect(texto).toContain('$');
    expect(formatearDinero('3')).toContain('3,00');
    expect(formatearDinero(null)).toBe('');
    expect(formatearDinero('')).toBe('');
    expect(formatearDinero('abc')).toBe('');
  });

  it('deberia redondear a centavos sin errores de coma flotante', () => {
    expect(redondearDinero(1.005)).toBe(1.01);
    expect(redondearDinero(0.1 + 0.2)).toBe(0.3);
    expect(redondearDinero(2.344)).toBe(2.34);
  });

  it('deberia dar la fecha de hoy en Ecuador', () => {
    expect(obtenerHoyEcuador(new Date('2026-12-09T03:00:00Z'))).toBe('2026-12-08');
    expect(obtenerHoyEcuador(new Date('2026-12-09T15:00:00Z'))).toBe('2026-12-09');
  });
});
