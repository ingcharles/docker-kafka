import { describe, expect, it } from 'vitest';
import { ANCHOS_TICKET_MM, tieneTicket } from './ticket';

describe('ticket', () => {
  it('deberia tener ticket la factura, las notas y la liquidacion', () => {
    for (const tipo of ['FACTURA', 'NOTA_CREDITO', 'NOTA_DEBITO', 'LIQUIDACION_COMPRA']) {
      expect(tieneTicket(tipo)).toBe(true);
    }
  });

  it('deberia no tener ticket la guia de remision ni la retencion', () => {
    expect(tieneTicket('GUIA_REMISION')).toBe(false);
    expect(tieneTicket('RETENCION')).toBe(false);
  });

  it('deberia ofrecer los anchos de 80 y 58 mm, el de 80 primero', () => {
    expect(ANCHOS_TICKET_MM).toEqual([80, 58]);
  });
});
