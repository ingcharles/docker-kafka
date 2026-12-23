import {
  ERROR_FECHA_ANULACION_FUTURA, ERROR_MOTIVO_ANULACION, ERROR_MOTIVO_ANULACION_LARGO, MOTIVO_ANULACION_MAXIMO, armarNumero, calcularIvaLinea, calcularTotalLinea, elegirEtapaXml,
  estaAutorizado, obtenerNombreEstado, puedeAnular, puedeReenviarCorreo, puedeReintentar, tieneRide, validarAnulacion,
} from './comprobante';

describe('comprobante', () => {
  it('deberia armar el numero y los nombres visibles', () => {
    expect(armarNumero({ establecimiento: '001', puntoEmision: '002', secuencial: '000000123' })).toBe('001-002-000000123');
    expect(obtenerNombreEstado('NOTIFICADO')).toBe('Autorizado y enviado por correo');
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

describe('lineas del detalle', () => {
  const linea = {
    precioTotalSinImpuesto: 10,
    impuestos: [
      { codigo: '2', codigoPorcentaje: '4', tarifa: 15, baseImponible: 10, valor: 1.5 },
      { codigo: '3', codigoPorcentaje: '3011', tarifa: 5, baseImponible: 10, valor: 0.5 },
    ],
  };

  it('deberia sumar solo el IVA en el IVA de la linea', () => {
    expect(calcularIvaLinea(linea)).toBe(1.5);
  });

  it('deberia sumar subtotal e impuestos en el total de la linea', () => {
    expect(calcularTotalLinea(linea)).toBe(12);
  });

  it('deberia dar cero de IVA y el subtotal como total si la linea no tiene impuestos', () => {
    expect(calcularIvaLinea({ impuestos: [] })).toBe(0);
    expect(calcularTotalLinea({ precioTotalSinImpuesto: 7.25, impuestos: [] })).toBe(7.25);
  });
});
