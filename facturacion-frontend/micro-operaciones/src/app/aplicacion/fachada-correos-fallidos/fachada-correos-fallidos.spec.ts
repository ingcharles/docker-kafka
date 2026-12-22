import { TestBed } from '@angular/core/testing';
import { ERROR_LIMITE_REENVIO } from '../../dominio/reenvio-correos/reenvio-correos';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { AccionesSagasEnMemoria, LecturaSagasEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { ACCIONES_SAGAS, LECTURA_SAGAS, SHELL } from '../puertos';
import { FachadaCorreosFallidos } from './fachada-correos-fallidos';

const BASE: Saga = {
  comprobanteId: 'c-1', state: 'NOTIFICACION_FALLIDA', empresaRuc: '1710034065001', claveAcceso: null, ambiente: 'PRUEBAS',
  failureReason: 'correo rechazado', createdAt: '2026-12-22T10:00:00Z', updatedAt: '2026-12-22T10:05:00Z', reintentos: 0,
  reintentosNotificacion: 2, steps: [],
};

function crear(solicitados = 3) {
  const acciones = new AccionesSagasEnMemoria(solicitados);
  const lectura = new LecturaSagasEnMemoria([BASE, { ...BASE, comprobanteId: 'c-2', state: 'NOTIFICADO' }]);
  const shell = new ShellEnMemoria();
  TestBed.configureTestingModule({
    providers: [
      FachadaCorreosFallidos,
      { provide: LECTURA_SAGAS, useValue: lectura },
      { provide: ACCIONES_SAGAS, useValue: acciones },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaCorreosFallidos), acciones, shell };
}

describe('FachadaCorreosFallidos', () => {
  it('deberia listar solo las sagas con el correo fallido', async () => {
    const { fachada } = crear();

    await fachada.correos.cargar();

    expect(fachada.correos.items().map((saga) => saga.comprobanteId)).toEqual(['c-1']);
  });

  it('deberia reenviar con el limite indicado y avisar cuantos se mandaron', async () => {
    const { fachada, acciones } = crear(3);

    const reenviados = await fachada.reenviar(50);

    expect(reenviados).toBe(true);
    expect(acciones.limites).toEqual([50]);
    expect(fachada.aviso()).toContain('3 correos');
  });

  it('deberia rechazar un limite fuera de rango sin llamar a la API', async () => {
    const { fachada, acciones } = crear();

    const reenviados = await fachada.reenviar(0);

    expect(reenviados).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_LIMITE_REENVIO);
    expect(acciones.limites).toEqual([]);
  });

  it('deberia abrir la saga elegida', () => {
    const { fachada, shell } = crear();

    fachada.abrir(BASE);

    expect(shell.rutas).toEqual(['sagas/c-1']);
  });
});
