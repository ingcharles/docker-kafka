import { describe, expect, it } from 'vitest';
import type { Suscripcion } from './interfaces/suscripcion';
import { convertirAImporte, describirCupo, describirEstado, describirVigencia, ERROR_SIN_VALOR, validarPago } from './suscripciones';

const SUSCRIPCION: Suscripcion = {
  id: '1', ruc: '1790012345001', establecimiento: null, planDescripcion: 'Pyme', comprobantesIncluidos: 500, consumidos: 3,
  total: 23, saldo: 0, estado: 'ACTIVA', vigenteDesde: '2027-01-15', vigenteHasta: '2027-02-14', compradorRazonSocial: 'Cliente',
};
const PAGO = { formaPago: '20', valor: '10,50', valorRetenido: '', referencia: '', pagadoEn: '' };

describe('suscripciones', () => {
  it('deberia describir el cupo con tope y sin tope', () => {
    expect(describirCupo(SUSCRIPCION)).toBe('3 de 500');
    expect(describirCupo({ ...SUSCRIPCION, comprobantesIncluidos: null })).toBe('3 (sin tope)');
  });

  it('deberia mostrar vencida solo la activa cuya vigencia ya paso', () => {
    expect(describirEstado(SUSCRIPCION, '2027-02-14')).toBe('Activa');
    expect(describirEstado(SUSCRIPCION, '2027-02-15')).toBe('Vencida');
  });

  it('deberia no correr la fecha al dia anterior', () => {
    expect(describirVigencia(SUSCRIPCION)).toContain('15');
    expect(describirVigencia({ ...SUSCRIPCION, vigenteDesde: null })).toBe('Sin activar');
  });

  it('deberia aceptar la coma decimal y rechazar un pago en cero o mayor que el saldo', () => {
    expect(convertirAImporte('10,50')).toBe(10.5);
    expect(validarPago(PAGO, 11.5)).toEqual([]);
    expect(validarPago({ ...PAGO, valor: '' }, 11.5)).toEqual([ERROR_SIN_VALOR]);
    expect(validarPago({ ...PAGO, valorRetenido: '2' }, 11.5)).toHaveLength(1);
  });
});
