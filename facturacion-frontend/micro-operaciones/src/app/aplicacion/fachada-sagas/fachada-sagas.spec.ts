import { TestBed } from '@angular/core/testing';
import { ERROR_RANGO_FECHAS } from '../../dominio/saga/saga';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { CatalogoEstadosSagaEnMemoria, LecturaSagasEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { CATALOGO_ESTADOS_SAGA, LECTURA_SAGAS, SHELL } from '../puertos';
import { FachadaSagas } from './fachada-sagas';

const SAGA: Saga = {
  comprobanteId: 'c-1', state: 'CREADO', empresaRuc: '1710034065001', claveAcceso: null, ambiente: 'PRUEBAS', failureReason: null,
  createdAt: '2026-12-22T10:00:00Z', updatedAt: '2026-12-22T10:05:00Z', reintentos: 0, reintentosNotificacion: 0, steps: [],
};
const OTRA: Saga = { ...SAGA, comprobanteId: 'c-2', state: 'AUTORIZADO' };

function crear() {
  const lectura = new LecturaSagasEnMemoria([SAGA, OTRA]);
  const shell = new ShellEnMemoria();
  TestBed.configureTestingModule({
    providers: [
      FachadaSagas,
      { provide: LECTURA_SAGAS, useValue: lectura },
      { provide: CATALOGO_ESTADOS_SAGA, useValue: new CatalogoEstadosSagaEnMemoria([{ valor: 'CREADO', texto: 'Creado' }]) },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaSagas), lectura, shell };
}

describe('FachadaSagas', () => {
  it('deberia listar las sagas y filtrar por estado en la API', async () => {
    const { fachada, lectura } = crear();

    await fachada.sagas.cargar();
    const aplicado = await fachada.filtrar({ state: 'AUTORIZADO' });

    expect(aplicado).toBe(true);
    expect(lectura.consultas.at(-1)).toEqual({ state: 'AUTORIZADO' });
    expect(fachada.sagas.items()).toEqual([OTRA]);
  });

  it('deberia rechazar un rango de fechas al reves sin consultar', async () => {
    const { fachada, lectura } = crear();

    const aplicado = await fachada.filtrar({ desde: '2026-12-22', hasta: '2026-12-01' });

    expect(aplicado).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_RANGO_FECHAS);
    expect(lectura.consultas).toEqual([]);
  });

  it('deberia abrir el detalle de la saga elegida', () => {
    const { fachada, shell } = crear();

    fachada.abrir(SAGA);

    expect(shell.rutas).toEqual(['sagas/c-1']);
  });

  it('deberia mostrar el nombre del estado del catalogo', async () => {
    const { fachada } = crear();

    await fachada.estados.cargar();

    expect(fachada.estados.obtenerTexto('CREADO')).toBe('Creado');
  });
});
