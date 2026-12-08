import { TestBed } from '@angular/core/testing';
import { AlmacenTokenEnMemoria, ClienteAutenticacionEnMemoria, CONFIGURACION_DE_PRUEBA, crearToken, FuenteMenuEnMemoria } from '../dobles-en-memoria';
import { EstadoShell } from './estado-shell';
import { ALMACEN_TOKEN, CLIENTE_AUTENTICACION, CONFIGURACION_SHELL, FUENTE_MENU } from '../puertos';

const TOKEN = crearToken({ sub: 'ana' });
const GRUPOS = [{ nombre: 'ventas', etiqueta: 'Ventas', items: [] }];

function crearEstado(fuente = new FuenteMenuEnMemoria(GRUPOS), almacen = new AlmacenTokenEnMemoria()): EstadoShell {
  TestBed.configureTestingModule({
    providers: [
      { provide: CLIENTE_AUTENTICACION, useValue: new ClienteAutenticacionEnMemoria('clave', TOKEN, { usuario: { nombre: 'Ana' }, permisos: ['ventas:*'], roles: [] }) },
      { provide: ALMACEN_TOKEN, useValue: almacen },
      { provide: CONFIGURACION_SHELL, useValue: CONFIGURACION_DE_PRUEBA },
      { provide: FUENTE_MENU, useValue: fuente },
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
});
