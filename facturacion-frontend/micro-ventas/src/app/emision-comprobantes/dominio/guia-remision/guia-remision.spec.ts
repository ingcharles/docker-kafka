import {
  DESTINATARIO_VACIO, DETALLE_VACIO, ERROR_SIN_DESTINATARIOS, PLACA_SIN_VEHICULO, armarTransporteInicial, contarBienes, validarGuiaRemision, validarTransporte,
} from './guia-remision';
import type { BorradorGuiaRemision } from './interfaces/borrador-guia-remision';
import type { DestinatarioGuia } from './interfaces/destinatario-guia';

const HOY = '2026-12-18';

const TRANSPORTE = {
  ...armarTransporteInicial(HOY), razonSocial: 'Transportes Prueba', tipoIdentificacion: '05', identificacion: '1710034065', placa: 'ABC1234', direccionPartida: 'Av. Principal 1',
};

function destinatario(cambios: Partial<DestinatarioGuia> = {}): DestinatarioGuia {
  return {
    ...DESTINATARIO_VACIO, clave: 1, identificacion: '1710034065', razonSocial: 'Cliente Prueba', direccion: 'Calle 2', motivoTraslado: 'Venta',
    detalles: [{ ...DETALLE_VACIO, clave: 1, codigoPrincipal: 'P1', descripcion: 'Producto', cantidad: 3 }], ...cambios,
  };
}

function borrador(cambios: Partial<BorradorGuiaRemision> = {}): BorradorGuiaRemision {
  return { transporte: TRANSPORTE, destinatarios: [destinatario()], adicionales: [], ...cambios };
}

describe('guia-remision', () => {
  it('deberia aceptar una guía completa', () => {
    expect(validarGuiaRemision(borrador(), HOY)).toEqual([]);
  });

  it('deberia exigir al menos un destinatario', () => {
    expect(validarGuiaRemision(borrador({ destinatarios: [] }), HOY)).toContain(ERROR_SIN_DESTINATARIOS);
  });

  it('deberia exigir que el traslado empiece hoy y no termine antes de empezar', () => {
    expect(validarTransporte({ ...TRANSPORTE, fechaInicio: '2026-12-19', fechaFin: '2026-12-19' }, HOY).join(' ')).toContain('empieza hoy');
    expect(validarTransporte({ ...TRANSPORTE, fechaFin: '2026-12-17' }, HOY).join(' ')).toContain('no puede terminar antes');
  });

  it('deberia exigir la placa y aceptar la de "sin vehículo"', () => {
    expect(validarTransporte({ ...TRANSPORTE, placa: '' }, HOY).join(' ')).toContain(PLACA_SIN_VEHICULO);
    expect(validarTransporte({ ...TRANSPORTE, placa: PLACA_SIN_VEHICULO }, HOY)).toEqual([]);
  });

  it('deberia ubicar el error en el destinatario y el bien', () => {
    const errores = validarGuiaRemision(borrador({ destinatarios: [destinatario({ detalles: [{ ...DETALLE_VACIO, clave: 1 }] })] }), HOY);
    expect(errores).toContain('Destinatario 1, bien 1: escribe el código.');
    expect(errores).toContain('Destinatario 1, bien 1: la cantidad debe ser mayor que cero.');
  });

  it('deberia exigir al menos un bien por destinatario', () => {
    expect(validarGuiaRemision(borrador({ destinatarios: [destinatario({ detalles: [] })] }), HOY)).toContain('Destinatario 1: agrega al menos un bien a trasladar.');
  });

  it('deberia pedir completo el comprobante de sustento solo si se empieza a llenar', () => {
    expect(validarGuiaRemision(borrador({ destinatarios: [destinatario({ numeroDocumentoSustento: '001-001-000000123' })] }), HOY).join(' ')).toContain('tipo del comprobante de sustento');
    expect(validarGuiaRemision(borrador({ destinatarios: [destinatario({ tipoDocumentoSustento: '01', numeroDocumentoSustento: '1' })] }), HOY).join(' ')).toContain('001-001-000000123');
    expect(validarGuiaRemision(borrador({ destinatarios: [destinatario({ tipoDocumentoSustento: '01', numeroDocumentoSustento: '001-001-000000123', fechaDocumentoSustento: '2026-12-10' })] }), HOY)).toEqual([]);
  });

  it('deberia validar el formato de la autorización y del establecimiento de destino', () => {
    const errores = validarGuiaRemision(borrador({ destinatarios: [destinatario({ autorizacionDocumentoSustento: '123', codigoEstablecimientoDestino: '1' })] }), HOY);
    expect(errores).toContain('Destinatario 1: la autorización del comprobante de sustento tiene de 10 a 49 dígitos.');
    expect(errores).toContain('Destinatario 1: el establecimiento de destino tiene 3 dígitos.');
  });

  it('deberia sumar los bienes de todos los destinatarios', () => {
    expect(contarBienes([destinatario(), destinatario({ clave: 2 })])).toBe(6);
  });
});
