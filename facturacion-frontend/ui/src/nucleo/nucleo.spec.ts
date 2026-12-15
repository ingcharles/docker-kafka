import '@angular/compiler';
import { HttpErrorResponse, HttpRequest, HttpResponse, type HttpEvent, type HttpHandlerFn } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { crearInterceptorAutenticacion, interceptorErrores } from './interceptores';
import { obtenerCredencialEmpresa, obtenerToken } from './puente-navegador';

const TOKEN_SESION = 'token-de-la-sesion';
const TOKEN_EMPRESA = 'token-de-la-empresa';
const URL_PETICION = 'http://api/recurso';

/** Shell de mentira: responde a los eventos mfe:* igual que el real. */
function simularShell(): EventTarget {
  const ventana = new EventTarget();
  ventana.addEventListener('mfe:token-request', (e) => (e as CustomEvent).detail.respond(TOKEN_SESION));
  ventana.addEventListener('mfe:company-request', (e) => (e as CustomEvent).detail.respond({ ruc: '1790000000001', token: TOKEN_EMPRESA }));
  return ventana;
}

function capturar(siguiente: { cabecera?: string | null }): HttpHandlerFn {
  return (peticion) => {
    siguiente.cabecera = peticion.headers.get('Authorization');
    return of(new HttpResponse({ status: 200 }) as HttpEvent<unknown>);
  };
}

function ejecutar(interceptor: ReturnType<typeof crearInterceptorAutenticacion>, peticion: HttpRequest<unknown>): Promise<string | null | undefined> {
  const visto: { cabecera?: string | null } = {};
  return new Promise((resolver, rechazar) => {
    (interceptor(peticion, capturar(visto)) as Observable<unknown>).subscribe({ complete: () => resolver(visto.cabecera), error: rechazar });
  });
}

describe('nucleo del micro', () => {
  beforeEach(() => vi.stubGlobal('window', simularShell()));
  afterEach(() => vi.unstubAllGlobals());

  it('deberia pedir al shell el token de la sesion y el de la empresa activa', async () => {
    expect(obtenerToken()).toBe(TOKEN_SESION);
    expect(await obtenerCredencialEmpresa()).toEqual({ ruc: '1790000000001', token: TOKEN_EMPRESA });
  });

  it('deberia agregar el token de la empresa cuando la credencial es de empresa', async () => {
    const cabecera = await ejecutar(crearInterceptorAutenticacion('empresa'), new HttpRequest('GET', URL_PETICION));
    expect(cabecera).toBe(`Bearer ${TOKEN_EMPRESA}`);
  });

  it('deberia agregar el token de la sesion cuando la credencial es de sesion', async () => {
    const cabecera = await ejecutar(crearInterceptorAutenticacion('sesion'), new HttpRequest('GET', URL_PETICION));
    expect(cabecera).toBe(`Bearer ${TOKEN_SESION}`);
  });

  it('deberia elegir la credencial segun la url de cada peticion', async () => {
    const interceptor = crearInterceptorAutenticacion(async (url) => (url.includes('/identidad/') ? 'sesion' : 'empresa'));
    expect(await ejecutar(interceptor, new HttpRequest('GET', 'http://api/identidad/usuarios'))).toBe(`Bearer ${TOKEN_SESION}`);
    expect(await ejecutar(interceptor, new HttpRequest('GET', 'http://api/empresas'))).toBe(`Bearer ${TOKEN_EMPRESA}`);
  });

  it('deberia respetar una peticion que ya trae su propia credencial', async () => {
    const propia = new HttpRequest('GET', URL_PETICION, { headers: undefined }).clone({ setHeaders: { Authorization: 'Bearer de-plataforma' } });
    expect(await ejecutar(crearInterceptorAutenticacion('empresa'), propia)).toBe('Bearer de-plataforma');
  });

  it('deberia avisar al shell cuando la API responde 401 y devolver el error de la api', async () => {
    const avisos: string[] = [];
    (window as unknown as EventTarget).addEventListener('mfe:unauthorized', () => avisos.push('401'));
    const siguiente: HttpHandlerFn = () => throwError(() => new HttpErrorResponse({ status: 401, error: { code: 'X' } }));
    const error = await new Promise<unknown>((resolver) => {
      (interceptorErrores(new HttpRequest('GET', URL_PETICION), siguiente) as Observable<unknown>).subscribe({ error: resolver });
    });
    expect(avisos).toEqual(['401']);
    expect(error).toBeDefined();
  });
});
