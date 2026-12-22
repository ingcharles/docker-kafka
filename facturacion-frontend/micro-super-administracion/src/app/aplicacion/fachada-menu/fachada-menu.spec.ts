import { TestBed } from '@angular/core/testing';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';
import { ERROR_PERMISO_DEL_MODULO } from '../../dominio/formularios/formularios';
import { RepositorioMenuEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_MENU, SHELL } from '../puertos';
import { AVISO_MODULO_BORRADO, AVISO_MODULO_CREADO, AVISO_OPCION_BORRADA, AVISO_OPCION_CREADA, FachadaMenu } from './fachada-menu';

const INVENTARIO: ModuloMenu = { codigo: 'inventario', etiqueta: 'Inventario', orden: 30, icono: 'inventario', opciones: 1 };
const VACIO: ModuloMenu = { codigo: 'vacio', etiqueta: 'Vacío', orden: 99, icono: null, opciones: 0 };
const ARTICULOS: OpcionMenu = { codigo: 'inventario.articulos', padre: 'inventario', modulo: 'inventario', ruta: 'articulos', etiqueta: 'Artículos', orden: 1, permiso: 'inventario:read', icono: null, hijos: 0 };
const OTRA: OpcionMenu = { codigo: 'reportes.stock', padre: 'reportes', modulo: 'reportes-inventario', ruta: 'stock', etiqueta: 'Stock', orden: 1, permiso: 'reportes-inventario:read', icono: null, hijos: 0 };
const CARPETA: OpcionMenu = { codigo: 'inventario', padre: null, modulo: null, ruta: null, etiqueta: 'Inventario', orden: 30, permiso: null, icono: 'inventario', hijos: 1 };

function crear() {
  const repositorio = new RepositorioMenuEnMemoria([INVENTARIO, VACIO], [CARPETA, ARTICULOS, OTRA]);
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
  it('deberia listar los modulos y dejar solo las opciones del modulo elegido', async () => {
    const { fachada } = crear();
    await fachada.modulos.cargar();
    await fachada.opciones.cargar();
    expect(fachada.modulos.items().map((modulo) => modulo.codigo)).toEqual(['inventario', 'vacio']);
    expect(fachada.opciones.items()).toHaveLength(3);

    await fachada.elegirModulo(INVENTARIO);
    expect(fachada.opciones.items()).toEqual([ARTICULOS]);

    await fachada.cerrarModulo();
    expect(fachada.opciones.items()).toHaveLength(3);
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

  it('deberia agregar una pantalla al arbol del menu', async () => {
    const { fachada, repositorio } = crear();
    await fachada.modulos.cargar();
    await fachada.opciones.cargar();

    const creada = await fachada.crearOpcion({ codigo: 'inventario.kardex', padre: 'inventario', etiqueta: 'Kárdex', orden: 2, icono: 'reportes', modulo: 'inventario', ruta: 'kardex', permiso: 'inventario:read' });

    expect(creada).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_OPCION_CREADA);
    expect(repositorio.opcionesCreadas[0]).toMatchObject({ codigo: 'inventario.kardex', ruta: 'kardex' });
    expect(fachada.opciones.items().map((opcion) => opcion.codigo)).toContain('inventario.kardex');
  });

  it('deberia cambiar y quitar una opcion, y mostrar el error si una carpeta todavia tiene contenido', async () => {
    const { fachada } = crear();
    await fachada.opciones.cargar();

    expect(await fachada.cambiarOpcion('inventario.articulos', { padre: 'inventario', etiqueta: 'Productos', orden: 1, icono: '', modulo: 'inventario', ruta: 'articulos', permiso: 'inventario:read' })).toBe(true);
    expect(fachada.opciones.items().find((opcion) => opcion.codigo === 'inventario.articulos')?.etiqueta).toBe('Productos');

    expect(await fachada.borrarOpcion(CARPETA)).toBe(false);
    expect(fachada.errorAccion()).toContain('todavía tiene opciones');

    expect(await fachada.borrarOpcion(OTRA)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_OPCION_BORRADA);
  });

  it('deberia rechazar una pantalla con el permiso de otro modulo', async () => {
    const { fachada, repositorio } = crear();

    const creada = await fachada.crearOpcion({ codigo: 'inventario.kardex', padre: 'inventario', etiqueta: 'Kárdex', orden: 2, icono: '', modulo: 'inventario', ruta: 'kardex', permiso: 'reportes:read' });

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
