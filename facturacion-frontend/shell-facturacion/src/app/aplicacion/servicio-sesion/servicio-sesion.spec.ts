import { TestBed } from '@angular/core/testing';
import type { DesafioAcceso } from '../../dominio/sesion/interfaces/desafio-acceso';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import { AlmacenTokenEnMemoria, ClienteAutenticacionEnMemoria, CODIGO_VALIDO, CONFIGURACION_DE_PRUEBA, crearToken } from '../dobles-en-memoria';
import { ALMACEN_TOKEN, CLIENTE_AUTENTICACION, CONFIGURACION_SHELL, ErrorAutenticacion } from '../puertos';
import { ServicioSesion } from './servicio-sesion';

const VENCE_EN_SEGUNDOS = 1_000;
const TOKEN = crearToken({ sub: 'ana', exp: VENCE_EN_SEGUNDOS });
const PERFIL = { usuario: { nombre: 'Ana' }, permisos: [], roles: ['ADMIN'] };

function crearServicio(almacen = new AlmacenTokenEnMemoria(), segundoFactor?: DesafioAcceso): ServicioSesion {
  TestBed.configureTestingModule({
    providers: [
      { provide: CLIENTE_AUTENTICACION, useValue: new ClienteAutenticacionEnMemoria('clave', TOKEN, PERFIL, segundoFactor) },
      { provide: ALMACEN_TOKEN, useValue: almacen },
      { provide: CONFIGURACION_SHELL, useValue: CONFIGURACION_DE_PRUEBA },
    ],
  });
  return TestBed.inject(ServicioSesion);
}

describe('ServicioSesion', () => {
  it('deberia iniciar sesion, guardar el token y traducir el rol a permisos', async () => {
    const almacen = new AlmacenTokenEnMemoria();
    const sesion = (await crearServicio(almacen).iniciarSesion('ana', 'clave')) as Sesion;
    expect(sesion.usuario.nombre).toBe('Ana');
    expect(sesion.permisos).toEqual(['*']);
    expect(almacen.leer()).toBe(TOKEN);
  });

  it('deberia devolver el desafio sin guardar nada cuando la cuenta usa segundo factor', async () => {
    const almacen = new AlmacenTokenEnMemoria();
    const desafio = { desafio: 'd1', requiereAlta: false };
    const resultado = await crearServicio(almacen, desafio).iniciarSesion('ana', 'clave');
    expect(resultado).toEqual(desafio);
    expect(almacen.leer()).toBeNull();
  });

  it('deberia entregar el token al verificar el codigo sin abrir todavia la sesion', async () => {
    const almacen = new AlmacenTokenEnMemoria();
    const servicio = crearServicio(almacen, { desafio: 'd1', requiereAlta: true });
    const { token, codigosRecuperacion } = await servicio.verificarSegundoFactor('d1', CODIGO_VALIDO);
    expect(codigosRecuperacion).toHaveLength(1);
    expect(almacen.leer()).toBeNull();
    await servicio.abrirSesion(token);
    expect(almacen.leer()).toBe(TOKEN);
  });

  it('deberia rechazar una clave incorrecta sin guardar nada', async () => {
    const almacen = new AlmacenTokenEnMemoria();
    await expect(crearServicio(almacen).iniciarSesion('ana', 'otra')).rejects.toBeInstanceOf(ErrorAutenticacion);
    expect(almacen.leer()).toBeNull();
  });

  it('deberia restaurar la sesion si el token sigue vigente', async () => {
    const sesion = await crearServicio(new AlmacenTokenEnMemoria(TOKEN)).restaurarSesion(0);
    expect(sesion?.usuario.nombre).toBe('Ana');
  });

  it('deberia descartar un token vencido', async () => {
    const almacen = new AlmacenTokenEnMemoria(TOKEN);
    expect(await crearServicio(almacen).restaurarSesion(VENCE_EN_SEGUNDOS * 1000)).toBeNull();
    expect(almacen.leer()).toBeNull();
  });

  it('deberia borrar el token que la API ya no acepta', async () => {
    const almacen = new AlmacenTokenEnMemoria(crearToken({ sub: 'otro' }));
    expect(await crearServicio(almacen).restaurarSesion(0)).toBeNull();
    expect(almacen.leer()).toBeNull();
  });

  it('deberia quedar sin sesion si no hay token', async () => {
    expect(await crearServicio().restaurarSesion()).toBeNull();
  });

  it('deberia cerrar la sesion', () => {
    const almacen = new AlmacenTokenEnMemoria(TOKEN);
    const servicio = crearServicio(almacen);
    expect(servicio.obtenerToken()).toBe(TOKEN);
    servicio.cerrarSesion();
    expect(servicio.obtenerToken()).toBeNull();
  });

  it('deberia avisar cuando vence el token', () => {
    vi.useFakeTimers();
    const alVencer = vi.fn();
    crearServicio(new AlmacenTokenEnMemoria(TOKEN)).vigilarVencimiento(alVencer, 0);
    vi.advanceTimersByTime(VENCE_EN_SEGUNDOS * 1000);
    expect(alVencer).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('deberia poder cancelar la vigilancia', () => {
    vi.useFakeTimers();
    const alVencer = vi.fn();
    const cancelar = crearServicio(new AlmacenTokenEnMemoria(TOKEN)).vigilarVencimiento(alVencer, 0);
    cancelar();
    vi.advanceTimersByTime(VENCE_EN_SEGUNDOS * 1000);
    expect(alVencer).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('deberia no vigilar un token sin vencimiento', () => {
    const cancelar = crearServicio(new AlmacenTokenEnMemoria(crearToken({ sub: 'x' }))).vigilarVencimiento(() => undefined);
    expect(cancelar()).toBeUndefined();
  });
});
