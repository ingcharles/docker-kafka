import { describirAlcance, describirEstado, TEXTO_REVOCADA, TEXTO_TODA_LA_EMPRESA, TEXTO_VENCIDA, TEXTO_VIGENTE } from './cuenta';

describe('describirAlcance', () => {
  it('deberia indicar toda la empresa cuando no hay establecimiento', () => {
    expect(describirAlcance(null, null)).toBe(TEXTO_TODA_LA_EMPRESA);
    expect(describirAlcance(undefined, '001')).toBe(TEXTO_TODA_LA_EMPRESA);
  });

  it('deberia indicar el establecimiento o el punto de emision', () => {
    expect(describirAlcance('001', null)).toBe('Establecimiento 001');
    expect(describirAlcance('001', '002')).toBe('001-002');
  });
});

describe('describirEstado', () => {
  const ahora = Date.parse('2026-12-06T12:00:00Z');

  it('deberia distinguir vigente, vencida y revocada', () => {
    expect(describirEstado({ revocada: false, fechaExpiracion: '2026-12-07T00:00:00Z' }, ahora)).toBe(TEXTO_VIGENTE);
    expect(describirEstado({ revocada: false, fechaExpiracion: '2026-12-01T00:00:00Z' }, ahora)).toBe(TEXTO_VENCIDA);
    expect(describirEstado({ revocada: true, fechaExpiracion: '2026-12-07T00:00:00Z' }, ahora)).toBe(TEXTO_REVOCADA);
  });
});
