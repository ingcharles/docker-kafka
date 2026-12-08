import { TestBed } from '@angular/core/testing';
import type { Miembro } from '../../dominio/accesos/accesos';
import { ERROR_CORREO, ERROR_PERMISO, ERROR_RUC } from '../../dominio/formularios/formularios';
import { RepositorioCatalogoEnMemoria, RepositorioExcepcionesEnMemoria, RepositorioMiembrosEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_CATALOGO, REPOSITORIO_EXCEPCIONES, REPOSITORIO_MIEMBROS, SHELL } from '../puertos';
import {
  AVISO_EXCEPCION_GUARDADA, AVISO_EXCEPCION_QUITADA, AVISO_MIEMBRO_AGREGADO, AVISO_MIEMBRO_REVOCADO, AVISO_ROL_CAMBIADO, ERROR_SIN_EMPRESA_ACTIVA, FachadaPersonas,
} from './fachada-personas';

const RUC = '1722039953001';
const ANA: Miembro = { usuarioId: 'u1', email: 'ana@example.com', nombres: 'Ana', apellidos: 'Paz', rol: 'OPERADOR' };

function crear(permisos: readonly string[] | null = ['administracion-accesos:*'], rucActivo: string | null = RUC) {
  const miembros = new RepositorioMiembrosEnMemoria([ANA]);
  const excepciones = new RepositorioExcepcionesEnMemoria([{ permiso: 'inventario:write', descripcion: 'x', efecto: 'DENEGAR' }]);
  const catalogo = new RepositorioCatalogoEnMemoria([], [{ codigo: 'inventario:write', modulo: 'inventario', accion: 'write', descripcion: 'x' }]);
  TestBed.configureTestingModule({
    providers: [
      FachadaPersonas,
      { provide: REPOSITORIO_MIEMBROS, useValue: miembros },
      { provide: REPOSITORIO_EXCEPCIONES, useValue: excepciones },
      { provide: REPOSITORIO_CATALOGO, useValue: catalogo },
      { provide: SHELL, useValue: new ShellEnMemoria(permisos, rucActivo) },
    ],
  });
  return { fachada: TestBed.inject(FachadaPersonas), miembros, excepciones };
}

describe('FachadaPersonas', () => {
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

  it('deberia cargar las personas de la empresa elegida', async () => {
    const { fachada, miembros } = crear();
    expect(await fachada.elegirEmpresa(` ${RUC} `)).toBe(true);
    expect(miembros.consultas[0]?.ruc).toBe(RUC);
    expect(fachada.miembros.items()).toEqual([ANA]);
  });

  it('deberia agregar una persona y recargar el listado desde la API', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    expect(await fachada.agregarMiembro({ email: ' luis@example.com ', rol: 'LECTURA' })).toBe(true);
    expect(miembros.agregados).toEqual([{ email: 'luis@example.com', rol: 'LECTURA' }]);
    expect(fachada.aviso()).toBe(AVISO_MIEMBRO_AGREGADO);
    expect(fachada.miembros.items().map((m) => m.email)).toContain('luis@example.com');
  });

  it('deberia no agregar con un correo invalido', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    expect(await fachada.agregarMiembro({ email: 'ana', rol: 'LECTURA' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_CORREO);
    expect(miembros.agregados).toHaveLength(0);
  });

  it('deberia cambiar el rol y quitar el acceso', async () => {
    const { fachada, miembros } = crear();
    await fachada.elegirEmpresa(RUC);
    await fachada.cambiarRol(ANA, 'ADMIN');
    expect(miembros.cambios).toEqual([{ usuarioId: 'u1', rol: 'ADMIN' }]);
    expect(fachada.aviso()).toBe(AVISO_ROL_CAMBIADO);
    await fachada.revocarMiembro(ANA);
    expect(fachada.aviso()).toBe(AVISO_MIEMBRO_REVOCADO);
    expect(fachada.miembros.items()).toEqual([]);
  });

  it('deberia mostrar las excepciones de la persona, guardar y quitar una', async () => {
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

  it('deberia no hacer nada con excepciones si no hay una persona elegida', async () => {
    const { fachada } = crear();
    expect(await fachada.quitarExcepcion({ permiso: 'a:b', descripcion: '', efecto: 'DENEGAR' })).toBe(false);
    fachada.cerrarExcepciones();
    expect(fachada.seleccionada()).toBeNull();
  });
});
