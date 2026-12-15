import { TestBed } from '@angular/core/testing';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';
import { ERROR_PERMISO_DEL_MODULO } from '../../dominio/formularios/formularios';
import { RepositorioMenuEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_MENU, SHELL } from '../puertos';
import { AVISO_MODULO_BORRADO, AVISO_MODULO_CREADO, AVISO_OPCION_CREADA, FachadaMenu } from './fachada-menu';

const INVENTARIO: ModuloMenu = { codigo: 'inventario', etiqueta: 'Inventario', orden: 30, icono: 'inventario', opciones: 1 };
const VACIO: ModuloMenu = { codigo: 'vacio', etiqueta: 'Vacío', orden: 99, icono: null, opciones: 0 };
const ARTICULOS: OpcionMenu = { modulo: 'inventario', ruta: 'articulos', etiqueta: 'Artículos', orden: 1, permiso: 'inventario:read', icono: null };

function crear() {
  const repositorio = new RepositorioMenuEnMemoria([INVENTARIO, VACIO], [ARTICULOS]);
  TestBed.configureTestingModule({
    providers: [
      FachadaMenu,
      { provide: REPOSITORIO_MENU, useValue: repositorio },
      { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaMenu), repositorio };
}

describe('FachadaMenu', () => {
  it('deberia listar los modulos y las pantallas del modulo elegido', async () => {
    const { fachada } = crear();
    await fachada.modulos.cargar();
    expect(fachada.modulos.items().map((modulo) => modulo.codigo)).toEqual(['inventario', 'vacio']);

    await fachada.elegirModulo(INVENTARIO);
    expect(fachada.opciones.items()).toEqual([ARTICULOS]);
  });

  it('deberia crear un modulo y volver a leer la lista', async () => {
    const { fachada, repositorio } = crear();
    await fachada.modulos.cargar();

    const creado = await fachada.crearModulo({ codigo: 'contabilidad', etiqueta: 'Contabilidad', orden: 90, icono: 'catalogo' });

    expect(creado).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_MODULO_CREADO);
    expect(repositorio.modulosCreados).toHaveLength(1);
    expect(fachada.modulos.items().map((modulo) => modulo.codigo)).toContain('contabilidad');
  });

  it('deberia rechazar un modulo con codigo mal formado sin llamar a la API', async () => {
    const { fachada, repositorio } = crear();

    const creado = await fachada.crearModulo({ codigo: 'Mal Codigo', etiqueta: 'X', orden: 1, icono: '' });

    expect(creado).toBe(false);
    expect(repositorio.modulosCreados).toHaveLength(0);
    expect(fachada.errorAccion()).toBeTruthy();
  });

  it('deberia agregar una pantalla al modulo elegido', async () => {
    const { fachada, repositorio } = crear();
    await fachada.modulos.cargar();
    await fachada.elegirModulo(INVENTARIO);

    const creada = await fachada.crearOpcion({ ruta: 'kardex', etiqueta: 'Kárdex', orden: 2, permiso: 'inventario:read', icono: 'reportes' });

    expect(creada).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_OPCION_CREADA);
    expect(repositorio.opcionesCreadas[0]).toMatchObject({ modulo: 'inventario', datos: { ruta: 'kardex' } });
    expect(fachada.moduloElegido()?.codigo).toBe('inventario');
  });

  it('deberia rechazar una pantalla con el permiso de otro modulo', async () => {
    const { fachada, repositorio } = crear();
    await fachada.elegirModulo(INVENTARIO);

    const creada = await fachada.crearOpcion({ ruta: 'kardex', etiqueta: 'Kárdex', orden: 2, permiso: 'reportes:read', icono: '' });

    expect(creada).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_PERMISO_DEL_MODULO);
    expect(repositorio.opcionesCreadas).toHaveLength(0);
  });

  it('deberia borrar un modulo sin pantallas y mostrar el error si todavia las tiene', async () => {
    const { fachada } = crear();
    await fachada.modulos.cargar();

    expect(await fachada.borrarModulo(VACIO)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_MODULO_BORRADO);

    expect(await fachada.borrarModulo(INVENTARIO)).toBe(false);
    expect(fachada.errorAccion()).toContain('todavía tiene pantallas');
  });
});
