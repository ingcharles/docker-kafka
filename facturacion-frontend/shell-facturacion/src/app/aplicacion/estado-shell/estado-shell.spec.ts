import { TestBed } from '@angular/core/testing';
import { crearErrorApi } from '@facturacion-frontend/comun';
import {
  AlmacenTokenEnMemoria, ClienteAutenticacionEnMemoria, CONFIGURACION_DE_PRUEBA, crearToken, FuenteMenuEnMemoria, FuenteTokenEmpresaEnMemoria, FuenteAparienciaEnMemoria,
} from '../dobles-en-memoria';
import type { TokenEmpresa } from '../../dominio/sesion/interfaces/token-empresa';
import { EstadoShell } from './estado-shell';
import { ALMACEN_TOKEN, CLIENTE_AUTENTICACION, CONFIGURACION_SHELL, FUENTE_APARIENCIA, FUENTE_MENU, FUENTE_TOKEN_EMPRESA } from '../puertos';
import type { FuenteTokenEmpresa } from '../interfaces/fuente-token-empresa';

const TOKEN = crearToken({ sub: 'ana' });
const MENU = [{ codigo: 'ventas', etiqueta: 'Ventas', opciones: [] }];

function crearEstado(
  fuente = new FuenteMenuEnMemoria(MENU),
  almacen = new AlmacenTokenEnMemoria(),
  tokens: FuenteTokenEmpresa = new FuenteTokenEmpresaEnMemoria(),
  cliente = new ClienteAutenticacionEnMemoria('clave', TOKEN, { usuario: { nombre: 'Ana' }, permisos: ['ventas:*'], roles: [] }),
): EstadoShell {
  TestBed.configureTestingModule({
    providers: [
      { provide: CLIENTE_AUTENTICACION, useValue: cliente },
      { provide: ALMACEN_TOKEN, useValue: almacen },
      { provide: CONFIGURACION_SHELL, useValue: CONFIGURACION_DE_PRUEBA },
      { provide: FUENTE_MENU, useValue: fuente },
      { provide: FUENTE_TOKEN_EMPRESA, useValue: tokens },
      { provide: FUENTE_APARIENCIA, useValue: new FuenteAparienciaEnMemoria() },
    ],
  });
  return TestBed.inject(EstadoShell);
}

const PRIMERA = { ruc: '1710034065001', rol: 'ADMIN' };
const SEGUNDA = { ruc: '1722039953001', rol: 'LECTURA' };
const TERCERA = { ruc: '1790000000001', rol: 'LECTURA' };

/** El perfil trae la primera empresa y quedan dos páginas por pedir. */
async function crearConPaginas(): Promise<{ estado: EstadoShell; cliente: ClienteAutenticacionEnMemoria }> {
  const perfil = { usuario: { nombre: 'Ana' }, permisos: ['ventas:*'], roles: [], empresas: [PRIMERA], hayMasEmpresas: true };
  const cliente = new ClienteAutenticacionEnMemoria('clave', TOKEN, perfil, undefined, [[SEGUNDA], [TERCERA]]);
  const estado = crearEstado(new FuenteMenuEnMemoria(MENU), new AlmacenTokenEnMemoria(), new FuenteTokenEmpresaEnMemoria(), cliente);
  await estado.iniciarSesion('ana', 'clave');
  return { estado, cliente };
}

function leerRucs(estado: EstadoShell): string[] {
  return (estado.sesion()?.empresas ?? []).map((empresa) => empresa.ruc);
}

describe('EstadoShell', () => {
  it('deberia agregar la pagina siguiente de empresas hasta que no queden', async () => {
    const { estado } = await crearConPaginas();

    await estado.cargarMasEmpresas();
    await estado.cargarMasEmpresas();
    await estado.cargarMasEmpresas();

    expect(leerRucs(estado)).toEqual([PRIMERA.ruc, SEGUNDA.ruc, TERCERA.ruc]);
    expect(estado.sesion()?.hayMasEmpresas).toBe(false);
  });

  it('deberia guardar el error de una pagina y dejar reintentar', async () => {
    const { estado, cliente } = await crearConPaginas();
    const listar = cliente.listarEmpresas.bind(cliente);
    cliente.listarEmpresas = () => Promise.reject(crearErrorApi(503, { codigo: 'GEN-503', message: 'Sin conexión' }));

    await estado.cargarMasEmpresas();
    expect(estado.errorEmpresas()).toContain('Sin conexión');
    expect(leerRucs(estado)).toEqual([PRIMERA.ruc]);

    cliente.listarEmpresas = listar;
    await estado.cargarMasEmpresas();
    expect(estado.errorEmpresas()).toBeUndefined();
    expect(leerRucs(estado)).toEqual([PRIMERA.ruc, SEGUNDA.ruc]);
  });

  it('deberia descartar una pagina que llega despues de cerrar la sesion', async () => {
    const { estado } = await crearConPaginas();

    const pendiente = estado.cargarMasEmpresas();
    estado.cerrarSesion();
    await pendiente;

    expect(estado.sesion()).toBeNull();
  });

  it('deberia pedir paginas hasta encontrar la empresa recien creada', async () => {
    const { estado } = await crearConPaginas();

    await estado.recargarEmpresas(TERCERA.ruc);

    expect(leerRucs(estado)).toContain(TERCERA.ruc);
    expect(estado.rucActivo()).toBe(TERCERA.ruc);
  });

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
    expect(await estado.cargarMenu(sesion)).toEqual(MENU);
    expect(estado.menu()).toEqual(MENU);
  });

  it('deberia guardar el error del menu sin romper el shell', async () => {
    const estado = crearEstado(new FuenteMenuEnMemoria(new Error('No se pudo leer /mfes.json')));
    await estado.iniciarSesion('ana', 'clave');
    expect(await estado.cargarMenu(estado.sesion()!)).toEqual([]);
    expect(estado.errorMenu()).toBe('No se pudo leer /mfes.json');
  });

  it('deberia limpiar todo al cerrar sesion', async () => {
    const almacen = new AlmacenTokenEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU), almacen);
    await estado.iniciarSesion('ana', 'clave');
    await estado.cargarMenu(estado.sesion()!);
    estado.cerrarSesion();
    expect(estado.sesion()).toBeNull();
    expect(estado.menu()).toBeNull();
    expect(almacen.leer()).toBeNull();
  });

  it('deberia pedir el menu con la primera empresa y cambiarlo al elegir otra', async () => {
    const fuente = new FuenteMenuEnMemoria(MENU);
    const estado = crearEstado(fuente);
    await estado.iniciarSesion('ana', 'clave');
    estado.sesion.update((s) => ({ ...s!, empresas: [{ ruc: '1710034065001', rol: 'ADMIN' }, { ruc: '1722039953001', rol: 'LECTURA' }] }));
    await estado.cargarMenu(estado.sesion()!);
    await estado.elegirEmpresa('1722039953001');
    expect(fuente.rucsPedidos).toEqual(['1710034065001', '1722039953001']);
    expect(estado.rucActivo()).toBe('1722039953001');
  });

  it('deberia tomar los permisos que calcula la API para la empresa activa', async () => {
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU, ['administracion-accesos:read']));
    await estado.iniciarSesion('ana', 'clave');
    await estado.cargarMenu(estado.sesion()!);
    expect(estado.sesion()!.permisos).toEqual(['administracion-accesos:read']);
  });

  it('deberia no dar credencial de empresa sin empresa activa', async () => {
    const estado = crearEstado();
    await estado.iniciarSesion('ana', 'clave');
    expect(await estado.obtenerCredencialEmpresa()).toBeNull();
  });

  it('deberia pedir el token de la empresa activa una sola vez mientras siga vigente', async () => {
    const tokens = new FuenteTokenEmpresaEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU), new AlmacenTokenEnMemoria(), tokens);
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
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.rucActivo.set('1710034065001');

    await Promise.all([estado.obtenerCredencialEmpresa(), estado.obtenerCredencialEmpresa(), estado.obtenerCredencialEmpresa()]);

    expect(tokens.pedidos).toHaveLength(1);
  });

  it('deberia pedir otro token al cambiar de empresa y cuando el anterior esta por vencer', async () => {
    const tokens = new FuenteTokenEmpresaEnMemoria();
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.sesion.update((s) => ({ ...s!, empresas: [{ ruc: '1710034065001', rol: 'ADMIN' }, { ruc: '1722039953001', rol: 'LECTURA' }] }));
    await estado.cargarMenu(estado.sesion()!);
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
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU), new AlmacenTokenEnMemoria(), tokens);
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
    const estado = crearEstado(new FuenteMenuEnMemoria(MENU), new AlmacenTokenEnMemoria(), tokens);
    await estado.iniciarSesion('ana', 'clave');
    estado.rucActivo.set('1710034065001');

    await estado.obtenerCredencialEmpresa();
    await estado.obtenerCredencialEmpresa();

    expect(tokens.pedidos).toHaveLength(2);
  });
});

describe('EstadoShell y el color de la empresa', () => {
  async function crearConColores(colores: Record<string, string>, rutaApariencia = '/apariencia/{ruc}', logos: Record<string, string> = {}) {
    const apariencia = new FuenteAparienciaEnMemoria(colores, logos);
    TestBed.configureTestingModule({
      providers: [
        { provide: CLIENTE_AUTENTICACION, useValue: new ClienteAutenticacionEnMemoria('clave', TOKEN, { usuario: { nombre: 'Ana' }, permisos: [], roles: [] }) },
        { provide: ALMACEN_TOKEN, useValue: new AlmacenTokenEnMemoria() },
        { provide: CONFIGURACION_SHELL, useValue: { ...CONFIGURACION_DE_PRUEBA, rutaApariencia } },
        { provide: FUENTE_MENU, useValue: new FuenteMenuEnMemoria(MENU) },
        { provide: FUENTE_TOKEN_EMPRESA, useValue: new FuenteTokenEmpresaEnMemoria() },
        { provide: FUENTE_APARIENCIA, useValue: apariencia },
      ],
    });
    const estado = TestBed.inject(EstadoShell);
    await estado.iniciarSesion('ana', 'clave');
    return { estado, apariencia };
  }

  it('deberia tomar el color de la empresa activa y quitarlo al cerrar sesion', async () => {
    const { estado } = await crearConColores({ '1710034065001': 'VERDE' });
    estado.rucActivo.set('1710034065001');

    await estado.cargarApariencia();
    expect(estado.claseColor()).toBe('VERDE');

    estado.rucActivo.set('1790000000001');
    await estado.cargarApariencia();
    expect(estado.claseColor()).toBeNull();

    estado.rucActivo.set('1710034065001');
    await estado.cargarApariencia();
    estado.cerrarSesion();
    expect(estado.claseColor()).toBeNull();
  });

  it('deberia mostrar el logo de la empresa activa y no dejar el de la anterior', async () => {
    const { estado } = await crearConColores({}, '/apariencia/{ruc}', { '1710034065001': 'data:image/png;base64,AA==' });
    estado.rucActivo.set('1710034065001');

    await estado.cargarApariencia();
    expect(estado.logoEmpresa()).toBe('data:image/png;base64,AA==');

    await estado.elegirEmpresa('1790000000001');
    expect(estado.logoEmpresa()).toBeNull();
  });

  it('deberia no pedir nada si no hay ruta configurada', async () => {
    const { estado, apariencia } = await crearConColores({}, '');
    estado.rucActivo.set('1710034065001');

    await estado.cargarApariencia();

    expect(apariencia.pedidos).toEqual([]);
  });
});
