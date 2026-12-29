import { describe, expect, it } from 'vitest';
import { leerAnchoTicket, tieneTicket } from './ticket';

describe('ticket', () => {
  it('deberia usar el ancho que dice la cabecera y, sin ella, 80 mm', () => {
    expect(leerAnchoTicket('58')).toBe(58);
    expect(leerAnchoTicket(null)).toBe(80);
    expect(leerAnchoTicket('x')).toBe(80);
  });

  it('deberia ofrecer ticket solo a los comprobantes con precios', () => {
    expect(tieneTicket('FACTURA')).toBe(true);
    expect(tieneTicket('RETENCION')).toBe(false);
  });
});
