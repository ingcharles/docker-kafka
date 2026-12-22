import { TestBed } from '@angular/core/testing';
import type { ApiKey } from '../../dominio/cuenta/interfaces/api-key';
import { ERROR_RUC } from '../../dominio/formularios/formularios';
import { RepositorioApiKeysEnMemoria, RepositorioEmpresasEnMemoria, RepositorioRolesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_API_KEYS, REPOSITORIO_EMPRESAS, REPOSITORIO_ROLES, SHELL } from '../puertos';
import { AVISO_API_KEY_CREADA, AVISO_API_KEY_REVOCADA, AVISO_EMPRESA_ABANDONADA, FachadaCuenta } from './fachada-cuenta';

const RUC = '1722039953001';
const EXISTENTE: ApiKey = {
  id: 'k1', nombre: 'existente', ruc: RUC, rol: 'ADMIN', fechaCreacion: '2026-12-01T00:00:00Z', fechaExpiracion: '2027-12-01T00:00:00Z', revocada: false,
};

function crear(permisos: readonly string[] | null = ['cuenta-usuario:*']) {
  const apiKeys = new RepositorioApiKeysEnMemoria([EXISTENTE]);
  const empresas = new RepositorioEmpresasEnMemoria([{ ruc: RUC, rol: 'ADMIN' }]);
  TestBed.configureTestingModule({
    providers: [
      FachadaCuenta,
      { provide: REPOSITORIO_API_KEYS, useValue: apiKeys },
      { provide: REPOSITORIO_ROLES, useValue: new RepositorioRolesEnMemoria([{ codigo: 'ADMIN', nombre: 'Administrador', descripcion: 'x' }]) },
      { provide: REPOSITORIO_EMPRESAS, useValue: empresas },
      { provide: SHELL, useValue: new ShellEnMemoria(permisos) },
    ],
  });
  return { fachada: TestBed.inject(FachadaCuenta), apiKeys, empresas };
}

describe('FachadaCuenta: acciones', () => {
  it('deberia permitir escribir solo con el permiso de escritura', async () => {
    const { fachada } = crear(['cuenta-usuario:read']);
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(false);
  });

  it('deberia no permitir escribir fuera del shell', async () => {
    const { fachada } = crear(null);
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(false);
  });

  it('deberia crear la api-key, guardar su valor y recargar el listado desde la API', async () => {
    const { fachada, apiKeys } = crear();
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(true);
    const creada = await fachada.crearApiKey({ nombre: ' nueva ', ruc: RUC, expiracionEnDias: 30, establecimiento: ' ', puntoEmision: '' });
    expect(creada).toBe(true);
    expect(apiKeys.creadas).toEqual([{ nombre: 'nueva', ruc: RUC, expiracionEnDias: 30 }]);
    expect(fachada.apiKeyCreada()?.valor).toContain('valor-secreto');
    expect(fachada.aviso()).toBe(AVISO_API_KEY_CREADA);
    expect(fachada.apiKeys.items().map((apiKey) => apiKey.nombre)).toContain('nueva');
  });

  it('deberia enviar establecimiento y punto de emision cuando ambos vienen', async () => {
    const { fachada, apiKeys } = crear();
    await fachada.crearApiKey({ nombre: 'caja', ruc: RUC, expiracionEnDias: 0, establecimiento: '001', puntoEmision: '002' });
    expect(apiKeys.creadas[0]).toMatchObject({ establecimiento: '001', puntoEmision: '002' });
  });

  it('deberia no llamar a la API si el formulario es invalido y mostrar el motivo', async () => {
    const { fachada, apiKeys } = crear();
    expect(await fachada.crearApiKey({ nombre: 'x', ruc: '12', expiracionEnDias: 30 })).toBe(false);
    expect(apiKeys.creadas).toEqual([]);
    expect(fachada.errorAccion()).toBe(ERROR_RUC);
  });

  it('deberia mostrar el error de la API con su codigo cuando el nombre ya existe', async () => {
    const { fachada } = crear();
    expect(await fachada.crearApiKey({ nombre: 'existente', ruc: RUC, expiracionEnDias: 30 })).toBe(false);
    expect(fachada.errorAccion()).toBe('Ya existe una api-key con ese nombre. (IDN-409-004)');
    expect(fachada.apiKeyCreada()).toBeNull();
    expect(fachada.ocupado()).toBe(false);
  });

  it('deberia descartar el valor de la api-key creada', async () => {
    const { fachada } = crear();
    await fachada.crearApiKey({ nombre: 'otra', ruc: RUC, expiracionEnDias: 30 });
    fachada.descartarClave();
    expect(fachada.apiKeyCreada()).toBeNull();
  });

  it('deberia revocar una api-key y recargar la pagina actual', async () => {
    const { fachada } = crear();
    await fachada.apiKeys.cargar();
    expect(await fachada.revocarApiKey(EXISTENTE)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_API_KEY_REVOCADA);
    expect(fachada.apiKeys.items()[0].revocada).toBe(true);
  });

  it('deberia abandonar una empresa y recargar el listado', async () => {
    const { fachada, empresas } = crear();
    await fachada.empresas.cargar();
    expect(await fachada.abandonarEmpresa({ ruc: RUC, rol: 'ADMIN' })).toBe(true);
    expect(empresas.abandonadas).toEqual([RUC]);
    expect(fachada.aviso()).toBe(AVISO_EMPRESA_ABANDONADA);
    expect(fachada.empresas.items()).toEqual([]);
  });

  it('deberia limpiar los mensajes', async () => {
    const { fachada } = crear();
    await fachada.revocarApiKey(EXISTENTE);
    fachada.limpiarMensajes();
    expect(fachada.aviso()).toBeUndefined();
    expect(fachada.errorAccion()).toBeUndefined();
  });
});
