import { armarLineaDeTiempo, ERROR_CLAVE_ACCESO, ERROR_RANGO_FECHAS, LONGITUD_CLAVE_ACCESO, puedeReintentar, validarFiltros } from './saga';
import type { Saga } from './interfaces/saga';

const SAGA: Saga = {
  comprobanteId: 'c-1', state: 'FIRMADO', empresaRuc: '1710034065001', claveAcceso: null, ambiente: 'PRUEBAS', failureReason: null,
  createdAt: '2026-12-22T10:00:00Z', updatedAt: '2026-12-22T10:05:00Z', reintentos: 0, reintentosNotificacion: 0,
  steps: [
    { stepName: 'FIRMAR_COMPROBANTE', status: 'ENVIADO', createdAt: '2026-12-22T10:00:02Z' },
    { stepName: 'COMPROBANTE_CREADO', status: 'RECIBIDO', createdAt: '2026-12-22T10:00:00Z' },
  ],
};

describe('puedeReintentar', () => {
  it('deberia permitir reintentar una saga detenida o expirada', () => {
    expect(puedeReintentar('CREADO')).toBe(true);
    expect(puedeReintentar('FIRMADO')).toBe(true);
    expect(puedeReintentar('EXPIRADA')).toBe(true);
  });

  it('deberia negar el reintento de una saga terminada', () => {
    expect(puedeReintentar('AUTORIZADO')).toBe(false);
    expect(puedeReintentar('NOTIFICACION_FALLIDA')).toBe(false);
  });
});

describe('validarFiltros', () => {
  it('deberia aceptar filtros vacios o completos y bien formados', () => {
    expect(validarFiltros({})).toEqual([]);
    expect(validarFiltros({ state: 'CREADO', desde: '2026-12-01', hasta: '2026-12-22', claveAcceso: '1'.repeat(LONGITUD_CLAVE_ACCESO) })).toEqual([]);
  });

  it('deberia rechazar un rango de fechas al reves', () => {
    expect(validarFiltros({ desde: '2026-12-22', hasta: '2026-12-01' })).toEqual([ERROR_RANGO_FECHAS]);
  });

  it('deberia rechazar una clave de acceso que no tiene 49 digitos', () => {
    expect(validarFiltros({ claveAcceso: '123' })).toEqual([ERROR_CLAVE_ACCESO]);
    expect(validarFiltros({ claveAcceso: 'a'.repeat(LONGITUD_CLAVE_ACCESO) })).toEqual([ERROR_CLAVE_ACCESO]);
  });
});

describe('armarLineaDeTiempo', () => {
  it('deberia ordenar los pasos por fecha y ponerles su nombre en español', () => {
    const pasos = [{ valor: 'COMPROBANTE_CREADO', texto: 'Comprobante creado' }, { valor: 'FIRMAR_COMPROBANTE', texto: 'Se pidió firmar el comprobante' }];
    const linea = armarLineaDeTiempo(SAGA, { pasos, estados: [] });

    expect(linea.map((evento) => evento.texto)).toEqual(['Comprobante creado', 'Se pidió firmar el comprobante']);
  });
});
