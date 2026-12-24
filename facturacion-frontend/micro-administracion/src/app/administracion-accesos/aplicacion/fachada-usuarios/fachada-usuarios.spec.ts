import { TestBed } from '@angular/core/testing';
import type { Miembro } from '../../dominio/accesos/interfaces/miembro';
import { ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO, ERROR_CORREO, ERROR_PERMISO, ERROR_RUC } from '../../dominio/formularios/formularios';
import { CatalogoEfectosPermisoEnMemoria, RepositorioCatalogoEnMemoria, RepositorioExcepcionesEnMemoria, RepositorioMiembrosEnMemoria, RepositorioSedesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { CATALOGO_EFECTOS_PERMISO, REPOSITORIO_CATALOGO, REPOSITORIO_EXCEPCIONES, REPOSITORIO_MIEMBROS, REPOSITORIO_SEDES, SHELL } from '../puertos';
import {
  AVISO_EXCEPCION_GUARDADA, AVISO_EXCEPCION_QUITADA, AVISO_MIEMBRO_AGREGADO, AVISO_MIEMBRO_REVOCADO, AVISO_ACCESO_CAMBIADO, ERROR_SIN_EMPRESA_ACTIVA, FachadaUsuarios,
} from './fachada-usuarios';

const RUC = '1722039953001';
const ANA: Miembro = { usuarioId: 'u1', email: 'ana@example.com', nombres: 'Ana', apellidos: 'Paz', rol: 'OPERADOR' };
const SIN_ALCANCE = { establecimiento: '', puntoEmision: '' };

function crear(permisos: readonly string[] | null = ['administracion-accesos:*'], rucActivo: string | null = RUC) {
  const miembros = new RepositorioMiembrosEnMemoria([ANA]);
  const excepciones = new RepositorioExcepcionesEnMemoria([{ permiso: 'inventario:write', descripcion: 'x', efecto: 'DENEGAR' }]);
  const catalogo = new RepositorioCatalogoEnMemoria([{ codigo: 'inventario:write', modulo: 'inventario', accion: 'write', descripcion: 'x' }], [{ codigo: 'OPERADOR', nombre: 'Operador', descripcion: 'Emite comprobantes' }]);
  const sedes = new RepositorioSedesEnMemoria(
    [{ id: 'e1', codigo: '001', direccion: 'Matriz' }, { id: 'e2', codigo: '002', direccion: 'Sucursal' }],
    { e1: [{ id: 'p1', codigo: '001', descripcion: null }, { id: 'p2', codigo: '002', descripcion: 'Caja 2' }] },
  );
  TestBed.configureTestingModule({
    providers: [
      FachadaUsuarios,
      { provide: REPOSITORIO_MIEMBROS, useValue: miembros },
      { provide: REPOSITORIO_EXCEPCIONES, useValue: excepciones },
      { provide: REPOSITORIO_CATALOGO, useValue: catalogo },
      { provide: REPOSITORIO_SEDES, useValue: sedes },
      { provide: CATALOGO_EFECTOS_PERMISO, useValue: new CatalogoEfectosPermisoEnMemoria() },
      { provide: SHELL, useValue: new ShellEnMemoria(permisos, rucActivo) },
    ],
  });
  return { fachada: TestBed.inject(FachadaUsuarios), miembros, excepciones };
}

describe('FachadaUsuarios', () => {
  it('deberia cargar los roles asignables una vez y mostrar su nombre en vez del código', async () => {
    const { fachada } = crear();
    expect(fachada.nombreDeRol('OPERADOR')).toBe('OPERADOR');
    await fachada.cargarRoles();
    expect(fachada.roles()).toEqual([{ codigo: 'OPERADOR', nombre: 'Operador', descripcion: 'Emite comprobantes' }]);
    expect(fachada.nombreDeRol('OPERADOR')).toBe('Operador');
    expect(fachada.nombreDeRol('OTRO')).toBe('OTRO');
  });

  it('deberia trabajar con la empresa activa del shell sin pedir el RUC', async () => {
    const { fachada } = crear();
    expect(await fachada.usarEmpresaDelShell()).toBe(true);
    expect(fachada.ruc()).toBe(RUC);
    expect(fachada.miembros.items()).toEqual([ANA]);
  });

  it('deberia avisar cuando el shell no tiene empresa activa', async () => {
    const { fachada } = crear(['administracion-accesos:*'], null);
    expect(await fachada.usarEmpresaDelShell()).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_EMPRESA_ACTIVA);
  });

  it('deberia permitir escribir solo con el permiso de escritura', async () => {
    const { fachada } = crear(['administracion-accesos:read']);
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(false);
  });

  it('deberia no llamar a la API con un RUC invalido y mostrar el motivo', async () => {
    const { fachada, miembros } = crear();
    expect(await fachada.elegirEmpresa('123')).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_RUC);
    expect(miembros.consultas).toHaveLength(0);
  });

  it('deberia cargar los usuarios de la empresa elegida', async () => {
    const { fachada, miembros } = crear();
    expect(await fachada.elegirEmpresa(` ${RUC} `)).toBe(true);
    expect(miembros.consultas[0]?.ruc).toBe(RUC);
    expect(fachada.miembros.items()).toEqual([ANA]);
  });

  it('deberia agregar un usuario y recargar el listado desde la API', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    expect(await fachada.agregarMiembro({ email: ' luis@example.com ', nombres: ' Luis ', apellidos: '', rol: 'LECTURA', alcance: { establecimiento: '002', puntoEmision: '001' } })).toBe(true);
    expect(miembros.agregados).toEqual([{ email: 'luis@example.com', nombres: 'Luis', apellidos: '', rol: 'LECTURA', alcance: { establecimiento: '002', puntoEmision: '001' } }]);
    expect(fachada.miembros.items().find((m) => m.email === 'luis@example.com')).toMatchObject({ establecimiento: '002', puntoEmision: '001' });
    expect(fachada.aviso()).toBe(AVISO_MIEMBRO_AGREGADO);
    expect(fachada.miembros.items().map((m) => m.email)).toContain('luis@example.com');
  });

  it('deberia no agregar con un correo invalido', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    expect(await fachada.agregarMiembro({ email: 'ana', nombres: '', apellidos: '', rol: 'LECTURA', alcance: SIN_ALCANCE })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_CORREO);
    expect(miembros.agregados).toHaveLength(0);
  });

  it('deberia cambiar el rol y quitar el acceso', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    await fachada.cambiarAcceso(ANA, 'ADMIN', SIN_ALCANCE);
    expect(miembros.cambios).toEqual([{ usuarioId: 'u1', rol: 'ADMIN', alcance: SIN_ALCANCE }]);
    expect(fachada.aviso()).toBe(AVISO_ACCESO_CAMBIADO);
    await fachada.revocarMiembro(ANA);
    expect(fachada.aviso()).toBe(AVISO_MIEMBRO_REVOCADO);
    expect(fachada.miembros.items()).toEqual([]);
  });

  it('deberia acotar a un usuario a un establecimiento y un punto de emision', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    await fachada.cambiarAcceso(ANA, 'OPERADOR', { establecimiento: '001', puntoEmision: '002' });
    expect(miembros.cambios).toEqual([{ usuarioId: 'u1', rol: 'OPERADOR', alcance: { establecimiento: '001', puntoEmision: '002' } }]);
    expect(fachada.miembros.items()[0]).toMatchObject({ establecimiento: '001', puntoEmision: '002' });
  });

  it('deberia rechazar un punto de emision sin establecimiento y no llamar a la API', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    expect(await fachada.cambiarAcceso(ANA, 'OPERADOR', { establecimiento: '', puntoEmision: '002' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_ALCANCE_PUNTO_SIN_ESTABLECIMIENTO);
    expect(miembros.cambios).toHaveLength(0);
  });

  it('deberia cargar los establecimientos una vez y los puntos del establecimiento elegido', async () => {
    const { fachada } = crear();
    await fachada.cargarEstablecimientos();
    expect(fachada.establecimientos().map((sede) => sede.codigo)).toEqual(['001', '002']);
    await fachada.cargarPuntos('001');
    expect(fachada.puntos().map((punto) => punto.codigo)).toEqual(['001', '002']);
    await fachada.cargarPuntos('002');
    expect(fachada.puntos()).toEqual([]);
    await fachada.cargarPuntos('');
    expect(fachada.puntos()).toEqual([]);
  });

  it('deberia mostrar las excepciones del usuario, guardar y quitar una', async () => {
    const { fachada, excepciones } = crear();
    await fachada.elegirEmpresa(RUC);
    await fachada.verExcepciones(ANA);
    expect(fachada.seleccionada()).toEqual(ANA);
    expect(fachada.excepciones.items()).toHaveLength(1);
    expect(fachada.permisosDisponibles()).toHaveLength(1);

    expect(await fachada.guardarExcepcion('inventario:write', 'CONCEDER')).toBe(true);
    expect(excepciones.guardadas).toEqual([{ usuarioId: 'u1', permiso: 'inventario:write', efecto: 'CONCEDER' }]);
    expect(fachada.aviso()).toBe(AVISO_EXCEPCION_GUARDADA);

    expect(await fachada.quitarExcepcion({ permiso: 'inventario:write', descripcion: 'x', efecto: 'CONCEDER' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_EXCEPCION_QUITADA);
    expect(fachada.excepciones.items()).toEqual([]);
  });

  it('deberia pedir el permiso antes de guardar una excepcion y mostrar el error de la API al quitar una inexistente', async () => {
    const { fachada } = crear();
    await fachada.elegirEmpresa(RUC);
    await fachada.verExcepciones(ANA);
    expect(await fachada.guardarExcepcion('', 'DENEGAR')).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_PERMISO);
    expect(await fachada.quitarExcepcion({ permiso: 'zzz:read', descripcion: '', efecto: 'DENEGAR' })).toBe(false);
    expect(fachada.errorAccion()).toContain('IDE-404-010');
  });

  it('deberia no hacer nada con excepciones si no hay un usuario elegida', async () => {
    const { fachada } = crear();
    expect(await fachada.quitarExcepcion({ permiso: 'a:b', descripcion: '', efecto: 'DENEGAR' })).toBe(false);
    fachada.cerrarExcepciones();
    expect(fachada.seleccionada()).toBeNull();
  });
});
