import { describe, expect, it } from 'vitest';
import { armarNumeroDesdeClaveAcceso } from './numero-comprobante';

describe('numero-comprobante', () => {
  it('deberia armar el numero desde la clave de acceso', () => {
    expect(armarNumeroDesdeClaveAcceso('2312202601172203995300110010010000001281906288114')).toBe('001-001-000000128');
  });

  it('deberia mostrar una raya si no hay clave o es corta', () => {
    expect(armarNumeroDesdeClaveAcceso(null)).toBe('—');
    expect(armarNumeroDesdeClaveAcceso('123')).toBe('—');
  });
});
