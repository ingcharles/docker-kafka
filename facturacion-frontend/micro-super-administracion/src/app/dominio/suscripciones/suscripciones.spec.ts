import { describe, expect, it } from 'vitest';
import type { Suscripcion } from './interfaces/suscripcion';
import { armarEmisor, convertirAImporte, describirCupo, describirEstado, describirVigencia, ERROR_EMPRESA, ERROR_ESTABLECIMIENTO,
  ERROR_FECHA_PAGO_FUTURA, ERROR_FORMA_PAGO, ERROR_PLAN, ERROR_SIN_VALOR, validarNuevaSuscripcion, validarPago } from './suscripciones';

const SUSCRIPCION: Suscripcion = {
  id: '1', ruc: '1790012345001', establecimiento: null, planDescripcion: 'Pyme', comprobantesIncluidos: 500, consumidos: 3,
  total: 23, saldo: 0, estado: 'ACTIVA', vigenteDesde: '2027-01-15', vigenteHasta: '2027-02-14', compradorRazonSocial: 'Cliente',
};
const PAGO = { formaPago: '20', valor: '10,50', valorRetenido: '', referencia: '', pagadoEn: '' };
const NUEVA = { ruc: '1790012345001', establecimiento: '', planCodigo: 'PYME', compradorRazonSocial: 'Cliente', compradorDireccion: '', compradorCorreo: '' };
const HOY = '2027-01-20';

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
    expect(validarPago(PAGO, 11.5, HOY)).toEqual([]);
    expect(validarPago({ ...PAGO, valor: '' }, 11.5, HOY)).toEqual([ERROR_SIN_VALOR]);
    expect(validarPago({ ...PAGO, valorRetenido: '2' }, 11.5, HOY)).toHaveLength(1);
    expect(validarPago({ ...PAGO, formaPago: '' }, 11.5, HOY)).toEqual([ERROR_FORMA_PAGO]);
  });

  it('deberia aceptar un pago de hoy y rechazar uno posterior', () => {
    expect(validarPago({ ...PAGO, pagadoEn: HOY }, 11.5, HOY)).toEqual([]);
    expect(validarPago({ ...PAGO, pagadoEn: '2027-01-21' }, 11.5, HOY)).toEqual([ERROR_FECHA_PAGO_FUTURA]);
  });

  it('deberia exigir empresa y plan y admitir la suscripcion sin establecimiento', () => {
    expect(validarNuevaSuscripcion(NUEVA)).toEqual([]);
    expect(validarNuevaSuscripcion({ ...NUEVA, establecimiento: '002' })).toEqual([]);
    expect(validarNuevaSuscripcion({ ...NUEVA, ruc: '', planCodigo: '', establecimiento: '2' }))
      .toEqual([ERROR_EMPRESA, ERROR_PLAN, ERROR_ESTABLECIMIENTO]);
  });

  it('deberia copiar la empresa registrada con su punto de facturacion', () => {
    const empresa = {
      ruc: NUEVA.ruc, razonSocial: 'Plataforma', nombreComercial: '', direccionMatriz: 'Quito', obligadoContabilidad: true,
      contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
      numeroResolucionGranContribuyente: null, agenteRetencion: null, regimenRimpe: null, ambiente: 'PRUEBAS',
    } as unknown as Parameters<typeof armarEmisor>[0];
    expect(armarEmisor(empresa, '001', '002')).toMatchObject({ ruc: NUEVA.ruc, nombreComercial: null, establecimiento: '001', puntoEmision: '002' });
  });
});
