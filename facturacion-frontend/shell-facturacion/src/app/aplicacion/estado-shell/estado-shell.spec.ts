import { TestBed } from '@angular/core/testing';
import {
  AlmacenTokenEnMemoria, ClienteAutenticacionEnMemoria, CONFIGURACION_DE_PRUEBA, crearToken, FuenteMenuEnMemoria, FuenteTokenEmpresaEnMemoria,
} from '../dobles-en-memoria';
import type { TokenEmpresa } from '../../dominio/sesion/interfaces/token-empresa';
import { EstadoShell } from './estado-shell';
import { ALMACEN_TOKEN, CLIENTE_AUTENTICACION, CONFIGURACION_SHELL, FUENTE_MENU, FUENTE_TOKEN_EMPRESA } from '../puertos';
import type { FuenteTokenEmpresa } from '../interfaces/fuente-token-empresa';

const TOKEN = crearToken({ sub: 'ana' });
const GRUPOS = [{ nombre: 'ventas', etiqueta: 'Ventas', items: [] }];

function crearEstado(
  fuente = new FuenteMenuEnMemoria(GRUPOS),
  almacen = new AlmacenTokenEnMemoria(),
  tokens: FuenteTokenEmpresa = new FuenteTokenEmpresaEnMemoria(),
): EstadoShell {
  TestBed.configureTestingModule({
    providers: [
      { provide: CLIENTE_AUTENTICACION, useValue: new ClienteAutenticacionEnMemoria('clave', TOKEN, { usuario: { nombre: 'Ana' }, permisos: ['ventas:*'], roles: [] }) },
      { provide: ALMACEN_TOKEN, useValue: almacen },
      { provide: CONFIGURACION_SHELL, useValue: CONFIGURACION_DE_PRUEBA },
      { provide: FUENTE_MENU, useValue: fuente },
      { provide: FUENTE_TOKEN_EMPRESA, useValue: tokens },
    ],
  });
  return TestBed.inject(EstadoShell);
}

describe('EstadoShell', () => {
  it('deberia empezar comprobando la sesion y quedar sin sesion si no hay token', async () => {
    const estado = crearEstado();
    expect(estado.sesion()).toBeUndefined();
    await estado.restaurar();
    expect(estado.sesion()).toBeNull();
  });

  it('deberia iniciar sesion y cargar el menu', async () => {
    const estado = crearEstado();
    await estado.iniciarSesion('ana', 'clave');
    const sesion = estado.sesion()!;
    expect(await estado.cargarGrupos(sesion)).toEqual(GRUPOS);
    expect(estado.grupos()).toEqual(GRUPOS);
  });

  it('deberia guardar el error del menu sin romper el shell', async () => {
    const estado = crearEstado(new FuenteMenuEnMemoria(new Error('No se pudo leer /mfes.json')));
    await estado.iniciarSesion('ana', 'clave');
    expect(await estado.cargarGrupos(estado.sesion()!)).toEqual([]);
    expect(estado.errorMenu()).toBe('No se pudo leer /mfes.json');
  });

  it('deberia limpiar todo al cerrar sesion', async () => {
    const almacen = new AlmacenTokenEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS), almacen);
    await estado.iniciarSesion('ana', 'clave');
    await estado.cargarGrupos(estado.sesion()!);
    estado.cerrarSesion();
    expect(estado.sesion()).toBeNull();
    expect(estado.grupos()).toBeNull();
    expect(almacen.leer()).toBeNull();
  });

  it('deberia pedir el menu con la primera empresa y cambiarlo al elegir otra', async () => {
    const fuente = new FuenteMenuEnMemoria(GRUPOS);
    const estado = crearEstado(fuente);
    await estado.iniciarSesion('ana', 'clave');
    estado.sesion.update((s) => ({ ...s!, empresas: [{ ruc: '1710034065001', rol: 'ADMIN' }, { ruc: '1722039953001', rol: 'LECTURA' }] }));
    await estado.cargarGrupos(estado.sesion()!);
    await estado.elegirEmpresa('1722039953001');
    expect(fuente.rucsPedidos).toEqual(['1710034065001', '1722039953001']);
    expect(estado.rucActivo()).toBe('1722039953001');
  });

  it('deberia tomar los permisos que calcula la API para la empresa activa', async () => {
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS, ['administracion-accesos:read']));
    await estado.iniciarSesion('ana', 'clave');
    await estado.cargarGrupos(estado.sesion()!);
    expect(estado.sesion()!.permisos).toEqual(['administracion-accesos:read']);
  });

  it('deberia no dar credencial de empresa sin empresa activa', async () => {
    const estado = crearEstado();
    await estado.iniciarSesion('ana', 'clave');
    expect(await estado.obtenerCredencialEmpresa()).toBeNull();
  });

  it('deberia pedir el token de la empresa activa una sola vez mientras siga vigente', async () => {
    const tokens = new FuenteTokenEmpresaEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.rucActivo.set('1710034065001');

    const primera = await estado.obtenerCredencialEmpresa();
    const segunda = await estado.obtenerCredencialEmpresa();

    expect(primera).toEqual({ ruc: '1710034065001', token: 'token-1710034065001-1' });
    expect(segunda).toEqual(primera);
    expect(tokens.pedidos).toEqual(['1710034065001']);
  });

  it('deberia compartir una sola llamada entre peticiones simultaneas', async () => {
    const tokens = new FuenteTokenEmpresaEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.rucActivo.set('1710034065001');

    await Promise.all([estado.obtenerCredencialEmpresa(), estado.obtenerCredencialEmpresa(), estado.obtenerCredencialEmpresa()]);

    expect(tokens.pedidos).toHaveLength(1);
  });

  it('deberia pedir otro token al cambiar de empresa y cuando el anterior esta por vencer', async () => {
    const tokens = new FuenteTokenEmpresaEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.sesion.update((s) => ({ ...s!, empresas: [{ ruc: '1710034065001', rol: 'ADMIN' }, { ruc: '1722039953001', rol: 'LECTURA' }] }));
    await estado.cargarGrupos(estado.sesion()!);
    await estado.obtenerCredencialEmpresa();

    await estado.elegirEmpresa('1722039953001');
    const otra = await estado.obtenerCredencialEmpresa();

    expect(otra?.ruc).toBe('1722039953001');
    expect(tokens.pedidos).toEqual(['1710034065001', '1722039953001']);
  });

  it('deberia entregar el token de la empresa actual si se cambia de empresa mientras se pide el de la anterior', async () => {
    const pendientes = new Map<string, (token: TokenEmpresa) => void>();
    const tokens: FuenteTokenEmpresa = {
      obtener: (ruc) => new Promise<TokenEmpresa>((resolver) => pendientes.set(ruc, resolver)),
    };
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.rucActivo.set('1710034065001');
    const credencialDeLaAnterior = estado.obtenerCredencialEmpresa();

    estado.rucActivo.set('1722039953001');
    const credencialDeLaActual = estado.obtenerCredencialEmpresa();
    pendientes.get('1710034065001')!({ ruc: '1710034065001', token: 'token-anterior', venceEn: Date.now() + 1_800_000 });
    pendientes.get('1722039953001')!({ ruc: '1722039953001', token: 'token-actual', venceEn: Date.now() + 1_800_000 });

    expect(await credencialDeLaActual).toEqual({ ruc: '1722039953001', token: 'token-actual' });
    expect(await credencialDeLaAnterior).toEqual({ ruc: '1722039953001', token: 'token-actual' });
  });

  it('deberia pedir uno nuevo si el token ya esta dentro del margen de renovacion', async () => {
    const tokens = new FuenteTokenEmpresaEnMemoria(1_000);
    const estado = crearEstado(new FuenteMenuEnMemoria(GRUPOS), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.rucActivo.set('1710034065001');

    await estado.obtenerCredencialEmpresa();
    await estado.obtenerCredencialEmpresa();

    expect(tokens.pedidos).toHaveLength(2);
  });
});
