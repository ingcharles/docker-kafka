import {
  ERROR_FECHA_ANULACION_FUTURA, ERROR_MOTIVO_ANULACION, ERROR_MOTIVO_ANULACION_LARGO, MOTIVO_ANULACION_MAXIMO, armarNumero, elegirEtapaXml,
  estaAutorizado, obtenerNombreEstado, obtenerNombreTipo, puedeAnular, puedeReenviarCorreo, puedeReintentar, tieneRide, validarAnulacion,
} from './comprobante';

describe('comprobante', () => {
  it('deberia armar el numero y los nombres visibles', () => {
    expect(armarNumero({ establecimiento: '001', puntoEmision: '002', secuencial: '000000123' })).toBe('001-002-000000123');
    expect(obtenerNombreEstado('NOTIFICADO')).toBe('Autorizado y enviado por correo');
    expect(obtenerNombreTipo('NOTA_CREDITO')).toBe('Nota de crédito');
  });

  it('deberia permitir anular, reenviar y bajar el XML autorizado solo si esta autorizado', () => {
    expect(estaAutorizado({ estado: 'NOTIFICADO' })).toBe(true);
    expect(puedeAnular({ estado: 'AUTORIZADO' })).toBe(true);
    expect(puedeAnular({ estado: 'ANULADO' })).toBe(false);
    expect(puedeReenviarCorreo({ estado: 'AUTORIZADO', compradorCorreo: 'a@b.ec' })).toBe(true);
    expect(puedeReenviarCorreo({ estado: 'AUTORIZADO', compradorCorreo: null })).toBe(false);
    expect(tieneRide({ estado: 'ANULADO' })).toBe(true);
    expect(elegirEtapaXml({ estado: 'ANULADO' })).toBe('autorizado');
    expect(elegirEtapaXml({ estado: 'NO_AUTORIZADO' })).toBe('generado');
  });

  it('deberia permitir reintentar solo lo que se detuvo antes del SRI', () => {
    expect(puedeReintentar({ estado: 'FIRMA_FALLIDA' })).toBe(true);
    expect(puedeReintentar({ estado: 'AUTORIZADO' })).toBe(false);
  });

  it('deberia validar la anulacion', () => {
    const hoy = '2026-12-08';
    expect(validarAnulacion({ motivo: 'Error en el valor', fechaAnulacion: '' }, hoy)).toEqual([]);
    expect(validarAnulacion({ motivo: ' ', fechaAnulacion: '2026-12-09' }, hoy)).toEqual([ERROR_MOTIVO_ANULACION, ERROR_FECHA_ANULACION_FUTURA]);
    expect(validarAnulacion({ motivo: 'x'.repeat(MOTIVO_ANULACION_MAXIMO + 1), fechaAnulacion: hoy }, hoy)).toEqual([ERROR_MOTIVO_ANULACION_LARGO]);
  });
});
