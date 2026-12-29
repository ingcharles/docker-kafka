import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { ERROR_ANULACION_FUERA_DE_PLAZO, ERROR_ANULACION_SIN_ACEPTACION, ERROR_MOTIVO_ANULACION } from '../../dominio/comprobante/comprobante';
import type { Historial } from '../../dominio/historial/interfaces/historial';
import { CatalogoEstadosComprobanteEnMemoria, CatalogosHistorialEnMemoria, CatalogoTiposComprobanteEnMemoria, ComprobantesEnMemoria, HistorialEnMemoria, ShellEnMemoria, crearComprobante } from '../dobles-en-memoria';
import { ACCIONES_COMPROBANTE, CATALOGOS_HISTORIAL, CATALOGO_ESTADOS_COMPROBANTE, CATALOGO_TIPOS_COMPROBANTE, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES, LECTURA_HISTORIAL, SHELL } from '../puertos';
import {
  AVISO_ANULADO, AVISO_CONSULTA_REABIERTA, AVISO_CORREO_REENVIADO, AVISO_REINTENTO, ERROR_NO_EXISTE, FachadaDetalle,
} from './fachada-detalle';

const HISTORIAL: Historial = {
  saga: { state: 'NOTIFICADO', failureReason: null, reintentos: 0, steps: [{ stepName: 'FIRMAR_COMPROBANTE', status: 'ENVIADO', createdAt: '2026-12-08T15:00:01Z' }] },
  envio: null,
  notificacion: null,
};

function crear(historial = new HistorialEnMemoria(HISTORIAL)) {
  const comprobantes = new ComprobantesEnMemoria([crearComprobante('1'), crearComprobante('2', { estado: 'FIRMA_FALLIDA' })]);
  const shell = new ShellEnMemoria(['consulta-comprobantes:*']);
  TestBed.configureTestingModule({
    providers: [
      FachadaDetalle,
      { provide: LECTURA_COMPROBANTES, useValue: comprobantes },
      { provide: DESCARGA_COMPROBANTES, useValue: comprobantes },
      { provide: CATALOGO_ESTADOS_COMPROBANTE, useValue: new CatalogoEstadosComprobanteEnMemoria() },      { provide: CATALOGO_TIPOS_COMPROBANTE, useValue: new CatalogoTiposComprobanteEnMemoria() },
      { provide: ACCIONES_COMPROBANTE, useValue: comprobantes },
      { provide: LECTURA_HISTORIAL, useValue: historial },
      { provide: CATALOGOS_HISTORIAL, useValue: new CatalogosHistorialEnMemoria([{ valor: 'FIRMAR_COMPROBANTE', texto: 'Se pidió firmar el comprobante' }]) },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaDetalle), comprobantes, historial, shell };
}

describe('FachadaDetalle', () => {
  it('deberia cargar el comprobante, sus lineas y su linea de tiempo', async () => {
    const { fachada } = crear();
    await fachada.cargar('1');
    expect(fachada.comprobante()?.id).toBe('1');
    expect(fachada.lineas.items()).toHaveLength(1);
    expect(fachada.lineaDeTiempo().map((evento) => evento.texto)).toEqual(['Se pidió firmar el comprobante']);
    expect(fachada.cargando()).toBe(false);
  });

  it('deberia avisar si no existe y mostrar el detalle aunque falle el historial', async () => {
    const { fachada, historial } = crear();
    await fachada.cargar('99');
    expect(fachada.errorCarga()).toBe(ERROR_NO_EXISTE);

    historial.falla = new ErrorApi(503, 'SAG-503', 'Orquestador caído');
    await fachada.cargar('1');
    expect(fachada.comprobante()?.id).toBe('1');
    expect(fachada.errorHistorial()).toBe('Orquestador caído (SAG-503)');
    expect(fachada.lineaDeTiempo()).toEqual([]);
  });

  it('deberia mostrar el error de carga del comprobante', async () => {
    const { fachada, comprobantes } = crear();
    comprobantes.obtener = () => Promise.reject(new ErrorApi(500, 'COMP-500', 'Falla'));
    await fachada.cargar('1');
    expect(fachada.errorCarga()).toBe('Falla (COMP-500)');
  });

  it('deberia ejecutar las acciones de recuperacion y volver a leer el comprobante', async () => {
    const { fachada, comprobantes } = crear();
    expect(await fachada.reenviarCorreo()).toBe(false); // sin comprobante cargado
    await fachada.cargar('1');
    expect(await fachada.reenviarCorreo()).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CORREO_REENVIADO);
    await fachada.reintentar();
    expect(fachada.aviso()).toBe(AVISO_REINTENTO);
    await fachada.reabrirConsulta();
    expect(fachada.aviso()).toBe(AVISO_CONSULTA_REABIERTA);
    expect(comprobantes.llamadas).toEqual(['correo:1', 'reintentar:1', 'reabrir:1']);
  });

  it('deberia anular validando antes y reflejar el nuevo estado', async () => {
    const { fachada, comprobantes } = crear();
    await fachada.cargar('1');
    expect(await fachada.anular({ motivo: '', fechaAnulacion: '', aceptadaPorReceptor: false }, '2026-12-08')).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_MOTIVO_ANULACION);

    expect(await fachada.anular({ motivo: 'Valor errado', fechaAnulacion: '2026-12-08', aceptadaPorReceptor: false }, '2026-12-08')).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_ANULADO);
    expect(fachada.comprobante()?.estado).toBe('ANULADO');
    expect(comprobantes.llamadas).toEqual(['anular:1:Valor errado']);

    expect(await fachada.anular({ motivo: 'Otra vez', fechaAnulacion: '', aceptadaPorReceptor: false })).toBe(false);
    expect(fachada.errorAccion()).toContain('no está autorizado');
  });

  it('deberia respetar el plazo y la aceptacion del receptor que informa el servidor', async () => {
    const { fachada, comprobantes } = crear();
    comprobantes.condicionAnulacion = { permitida: true, motivo: null, fechaLimite: '2027-01-07', requiereAceptacion: true };
    await fachada.cargar('1');
    const datos = { motivo: 'Valor errado', fechaAnulacion: '2027-01-08', aceptadaPorReceptor: false };

    expect(await fachada.anular(datos, '2027-01-10')).toBe(false);
    expect(fachada.errorAccion()).toBe(`${ERROR_ANULACION_FUERA_DE_PLAZO} ${ERROR_ANULACION_SIN_ACEPTACION}`);
    expect(comprobantes.llamadas).toEqual([]);
  });

  it('deberia volver al listado', () => {
    const { fachada, shell } = crear();
    fachada.volverAlListado();
    expect(shell.navegaciones).toEqual(['comprobantes']);
  });

  it('deberia descargar el XML y el RIDE del comprobante cargado', async () => {
    const { fachada, comprobantes } = crear();
    expect(await fachada.descargarRide()).toBeNull();
    expect(await fachada.descargarXml()).toBeNull();
    await fachada.cargar('2');
    await fachada.descargarXml();
    await fachada.descargarXml('firmado');
    await fachada.descargarRide();
    expect(comprobantes.llamadas).toEqual(['xml:2:generado', 'xml:2:firmado', 'ride:2']);

    comprobantes.descargarRide = () => Promise.reject(new ErrorApi(404, 'COMP-404', 'Sin RIDE'));
    expect(await fachada.descargarRide()).toBeNull();
    expect(fachada.errorAccion()).toBe('Sin RIDE (COMP-404)');
  });
});
