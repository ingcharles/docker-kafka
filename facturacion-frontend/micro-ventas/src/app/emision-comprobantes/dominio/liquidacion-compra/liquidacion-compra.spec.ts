import type { BorradorFactura } from '../factura/interfaces/borrador-factura';
import { IDENTIFICACION_CONSUMIDOR_FINAL, TIPO_CONSUMIDOR_FINAL } from '../identificacion/identificacion';
import { ERROR_PROVEEDOR_CONSUMIDOR_FINAL, validarLiquidacionCompra } from './liquidacion-compra';

const CONSUMIDOR_FINAL: BorradorFactura = {
  comprador: { tipoIdentificacion: TIPO_CONSUMIDOR_FINAL, identificacion: IDENTIFICACION_CONSUMIDOR_FINAL, razonSocial: 'CONSUMIDOR FINAL', direccion: '', correo: '' },
  lineas: [],
  pagos: [],
  adicionales: [],
};

describe('liquidación de compra', () => {
  it('deberia rechazar a un proveedor consumidor final', () => {
    expect(validarLiquidacionCompra(CONSUMIDOR_FINAL)).toContain(ERROR_PROVEEDOR_CONSUMIDOR_FINAL);
  });

  it('deberia revisar además lo mismo que una factura', () => {
    const errores = validarLiquidacionCompra({ ...CONSUMIDOR_FINAL, comprador: { ...CONSUMIDOR_FINAL.comprador, tipoIdentificacion: '05', identificacion: '' } });
    expect(errores).not.toContain(ERROR_PROVEEDOR_CONSUMIDOR_FINAL);
    expect(errores.length).toBeGreaterThan(0);
  });
});
