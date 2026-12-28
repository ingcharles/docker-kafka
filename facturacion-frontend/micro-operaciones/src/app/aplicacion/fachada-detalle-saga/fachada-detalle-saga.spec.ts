import { TestBed } from '@angular/core/testing';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { AccionesSagasEnMemoria, CatalogoEstadosSagaEnMemoria, CatalogosPasosSagaEnMemoria, LecturaSagasEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { ACCIONES_SAGAS, CATALOGOS_PASOS_SAGA, CATALOGO_ESTADOS_SAGA, LECTURA_SAGAS, SHELL } from '../puertos';
import { AVISO_REINTENTO, FachadaDetalleSaga } from './fachada-detalle-saga';

const SAGA: Saga = {
  comprobanteId: 'c-1', state: 'FIRMADO', empresaRuc: '1710034065001', claveAcceso: null, ambiente: 'PRUEBAS', failureReason: null,
  createdAt: '2026-12-22T10:00:00Z', updatedAt: '2026-12-22T10:05:00Z', reintentos: 1, reintentosNotificacion: 0,
  steps: [{ stepName: 'COMPROBANTE_CREADO', status: 'RECIBIDO', createdAt: '2026-12-22T10:00:00Z' }],
};

function crear(permisos: readonly string[] | null, saga: Saga = SAGA) {
  const acciones = new AccionesSagasEnMemoria();
  const shell = new ShellEnMemoria(permisos);
  TestBed.configureTestingModule({
    providers: [
      FachadaDetalleSaga,
      { provide: LECTURA_SAGAS, useValue: new LecturaSagasEnMemoria([saga]) },
      { provide: ACCIONES_SAGAS, useValue: acciones },
      { provide: CATALOGO_ESTADOS_SAGA, useValue: new CatalogoEstadosSagaEnMemoria() },
      { provide: CATALOGOS_PASOS_SAGA, useValue: new CatalogosPasosSagaEnMemoria([{ valor: 'COMPROBANTE_CREADO', texto: 'Comprobante creado' }]) },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaDetalleSaga), acciones, shell };
}

describe('FachadaDetalleSaga', () => {
  it('deberia cargar la saga y armar su linea de tiempo', async () => {
    const { fachada } = crear(['operaciones:read']);

    await fachada.pasos.cargar();
    await fachada.cargar('c-1');

    expect(fachada.saga()).toEqual(SAGA);
    expect(fachada.lineaDeTiempo().map((evento) => evento.texto)).toEqual(['Comprobante creado']);
  });

  it('deberia mostrar el error cuando no hay saga para el comprobante', async () => {
    const { fachada } = crear(['operaciones:read']);

    await fachada.cargar('no-existe');

    expect(fachada.saga()).toBeNull();
    expect(fachada.errorCarga()).toBeDefined();
  });

  it('deberia ofrecer el reintento solo a quien escribe y en una saga detenida', async () => {
    const quienEscribe = crear(['operaciones:write']);
    await quienEscribe.fachada.cargarPermisos();
    await quienEscribe.fachada.cargar('c-1');
    expect(quienEscribe.fachada.reintentable()).toBe(true);

    TestBed.resetTestingModule();
    const soloLectura = crear(['operaciones:read']);
    await soloLectura.fachada.cargarPermisos();
    await soloLectura.fachada.cargar('c-1');
    expect(soloLectura.fachada.reintentable()).toBe(false);

    TestBed.resetTestingModule();
    const terminada = crear(['operaciones:write'], { ...SAGA, state: 'AUTORIZADO' });
    await terminada.fachada.cargarPermisos();
    await terminada.fachada.cargar('c-1');
    expect(terminada.fachada.reintentable()).toBe(false);
  });

  it('deberia reintentar la saga y avisar', async () => {
    const { fachada, acciones } = crear(['operaciones:write']);
    await fachada.cargar('c-1');

    const reintentada = await fachada.reintentar();

    expect(reintentada).toBe(true);
    expect(acciones.reintentadas).toEqual(['c-1']);
    expect(fachada.aviso()).toBe(AVISO_REINTENTO);
  });

  it('deberia volver al listado de sagas', () => {
    const { fachada, shell } = crear(null);

    fachada.volverAlListado();

    expect(shell.rutas).toEqual(['sagas']);
  });
});
