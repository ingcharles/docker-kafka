import { diasParaVencer, ERROR_EXTENSION_CERTIFICADO, ERROR_SIN_ARCHIVO, ERROR_SIN_CLAVE, ERROR_TAMANO_CERTIFICADO, ERROR_TAMANO_LOGO, ERROR_TIPO_LOGO, estaPorVencer, TAMANO_MAXIMO_CERTIFICADO, TAMANO_MAXIMO_LOGO, validarCertificado, validarLogo } from './certificado';
import type { ArchivoElegido } from './interfaces/archivo-elegido';

const P12: ArchivoElegido = { nombre: 'firma.P12', tamano: 4000, tipo: 'application/x-pkcs12' };

describe('validarCertificado', () => {
  it('deberia aceptar un .p12 con contraseña', () => {
    expect(validarCertificado(P12, 'clave')).toEqual([]);
  });

  it('deberia pedir archivo', () => {
    expect(validarCertificado(null, 'clave')).toEqual([ERROR_SIN_ARCHIVO]);
  });

  it('deberia rechazar extension, tamaño y contraseña vacia', () => {
    const malo = { nombre: 'firma.txt', tamano: TAMANO_MAXIMO_CERTIFICADO + 1, tipo: 'text/plain' };
    expect(validarCertificado(malo, '')).toEqual([ERROR_EXTENSION_CERTIFICADO, ERROR_TAMANO_CERTIFICADO, ERROR_SIN_CLAVE]);
  });
});

describe('validarLogo', () => {
  it('deberia aceptar PNG y JPEG livianos', () => {
    expect(validarLogo({ nombre: 'l.png', tamano: 100, tipo: 'image/png' })).toEqual([]);
    expect(validarLogo({ nombre: 'l.jpg', tamano: 100, tipo: 'image/jpeg' })).toEqual([]);
  });

  it('deberia rechazar otros tipos y los muy pesados', () => {
    expect(validarLogo(null)).toEqual([ERROR_SIN_ARCHIVO]);
    expect(validarLogo({ nombre: 'l.gif', tamano: TAMANO_MAXIMO_LOGO + 1, tipo: 'image/gif' })).toEqual([ERROR_TIPO_LOGO, ERROR_TAMANO_LOGO]);
  });
});

describe('vencimiento', () => {
  const ahora = new Date('2026-12-06T00:00:00Z');

  it('deberia contar los dias que faltan', () => {
    expect(diasParaVencer('2026-12-16T00:00:00Z', ahora)).toBe(10);
    expect(diasParaVencer('2026-12-01T00:00:00Z', ahora)).toBe(-5);
  });

  it('deberia avisar desde 30 dias antes', () => {
    expect(estaPorVencer('2027-01-04T00:00:00Z', ahora)).toBe(true);
    expect(estaPorVencer('2027-03-01T00:00:00Z', ahora)).toBe(false);
  });
});
