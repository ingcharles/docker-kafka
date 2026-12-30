import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONFIGURACION_DE_PRUEBA } from '../../aplicacion/dobles-en-memoria';
import { CONFIGURACION_SHELL } from '../../aplicacion/puertos';
import { FuenteAparienciaHttp } from './fuente-apariencia-http';

function crear(rutaApariencia: string) {
  TestBed.configureTestingModule({
    providers: [FuenteAparienciaHttp, { provide: CONFIGURACION_SHELL, useValue: { ...CONFIGURACION_DE_PRUEBA, apiUrl: 'http://api', rutaApariencia } }],
  });
  return TestBed.inject(FuenteAparienciaHttp);
}

describe('FuenteAparienciaHttp', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('deberia pedir el color y el logo de la empresa con su token', async () => {
    const pedir = vi.fn().mockResolvedValue({ ok: true, json: () => Promise.resolve({ claseColor: 'VERDE', logo: 'data:image/png;base64,AA==' }) });
    vi.stubGlobal('fetch', pedir);

    expect(await crear('/apariencia/{ruc}').obtener('179', 't-1')).toEqual({ claseColor: 'VERDE', logo: 'data:image/png;base64,AA==' });

    expect(pedir.mock.calls[0][0]).toBe('http://api/apariencia/179');
    expect(pedir.mock.calls[0][1].headers.Authorization).toBe('Bearer t-1');
  });

  it('deberia dejar el color de la plataforma si la API no responde bien o no hay eleccion', async () => {
    const pedir = vi.fn()
      .mockResolvedValueOnce({ ok: false })
      .mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({ claseColor: null, logo: 'https://otro.sitio/logo.png' }) });
    vi.stubGlobal('fetch', pedir);
    const fuente = crear('http://otra/apariencia/{ruc}');

    expect(await fuente.obtener('179', 't')).toBeNull();
    expect(await fuente.obtener('179', 't')).toEqual({ claseColor: null, logo: null });
    expect(pedir.mock.calls[0][0]).toBe('http://otra/apariencia/179');
  });
});
