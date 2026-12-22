import { armarAvisoReenvio, ERROR_LIMITE_REENVIO, LIMITE_REENVIO_MAXIMO, validarLimiteReenvio } from './reenvio-correos';

describe('validarLimiteReenvio', () => {
  it('deberia aceptar un entero entre uno y quinientos', () => {
    expect(validarLimiteReenvio(1)).toBeNull();
    expect(validarLimiteReenvio(LIMITE_REENVIO_MAXIMO)).toBeNull();
  });

  it('deberia rechazar cero, un tope superado o un decimal', () => {
    expect(validarLimiteReenvio(0)).toBe(ERROR_LIMITE_REENVIO);
    expect(validarLimiteReenvio(LIMITE_REENVIO_MAXIMO + 1)).toBe(ERROR_LIMITE_REENVIO);
    expect(validarLimiteReenvio(2.5)).toBe(ERROR_LIMITE_REENVIO);
    expect(validarLimiteReenvio(Number.NaN)).toBe(ERROR_LIMITE_REENVIO);
  });
});

describe('armarAvisoReenvio', () => {
  it('deberia decir cuantos correos se mandaron a reenviar', () => {
    expect(armarAvisoReenvio(0)).toContain('No hay correos fallidos');
    expect(armarAvisoReenvio(1)).toContain('1 correo');
    expect(armarAvisoReenvio(7)).toContain('7 correos');
  });
});
