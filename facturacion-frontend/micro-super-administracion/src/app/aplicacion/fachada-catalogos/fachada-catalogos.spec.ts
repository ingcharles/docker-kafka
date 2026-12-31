import { TestBed } from '@angular/core/testing';
import type { ColumnaCatalogo } from '../../dominio/catalogos/interfaces/columna-catalogo';
import { RepositorioCatalogosSriEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_CATALOGOS_SRI, SHELL } from '../puertos';
import {
  AVISO_FILA_ACTUALIZADA,
  AVISO_FILA_DADA_DE_BAJA,
  AVISO_FILA_REACTIVADA,
  AVISO_FILA_REGISTRADA,
  FachadaCatalogos,
} from './fachada-catalogos';

const COLUMNAS: readonly ColumnaCatalogo[] = [
  { nombre: 'codigo', tipo: 'TEXTO', clave: true, requerido: true, maxLong: 2, valorPorDefecto: null },
  { nombre: 'descripcion', tipo: 'TEXTO', clave: false, requerido: true, maxLong: 300, valorPorDefecto: null },
  { nombre: 'activo', tipo: 'BOOLEANO', clave: false, requerido: false, maxLong: 0, valorPorDefecto: 'true' },
];
const CREDITO = { codigo: '01', descripcion: 'Crédito tributario', activo: true };

function crear(esSuperAdmin = true) {
  const repositorio = new RepositorioCatalogosSriEnMemoria(esSuperAdmin);
  repositorio.agregarCatalogo('sustento_tributario', COLUMNAS, [CREDITO]);
  TestBed.configureTestingModule({
    providers: [
      FachadaCatalogos,
      { provide: REPOSITORIO_CATALOGOS_SRI, useValue: repositorio },
      { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaCatalogos), repositorio };
}

const PLAN: readonly ColumnaCatalogo[] = [
  {
    nombre: 'iva_codigo_porcentaje', tipo: 'TEXTO', clave: false, requerido: true, maxLong: 4,
    referencia: { catalogo: 'tarifa_impuesto', columnaValor: 'codigo_porcentaje', columnaTexto: 'descripcion', filtro: { impuesto_codigo: '2' } },
  },
];

describe('FachadaCatalogos', () => {
  it('deberia quedarse con las columnas del ultimo catalogo elegido', async () => {
    const { fachada, repositorio } = crear();
    repositorio.agregarCatalogo('plan', PLAN, []);

    const anterior = fachada.elegir('sustento_tributario');
    await fachada.elegir('plan');
    await anterior;

    expect(fachada.columnas().map((columna) => columna.nombre)).toEqual(['iva_codigo_porcentaje']);
  });

  it('deberia ofrecer para una columna referida solo las filas vigentes que cumplen el filtro', async () => {
    const { fachada, repositorio } = crear();
    repositorio.agregarCatalogo('plan', PLAN, []);
    repositorio.agregarCatalogo('tarifa_impuesto', [], [
      { impuesto_codigo: '2', codigo_porcentaje: '4', descripcion: 'IVA 15%', activo: true },
      { impuesto_codigo: '2', codigo_porcentaje: '2', descripcion: 'IVA 12%', activo: false },
      { impuesto_codigo: '3', codigo_porcentaje: '3011', descripcion: 'ICE', activo: true },
    ]);

    await fachada.elegir('plan');

    expect(fachada.opciones()).toEqual({ iva_codigo_porcentaje: [{ valor: '4', texto: '4 · IVA 15%' }] });
  });

  it('deberia ofrecer las listas fijas de la categoria y la periodicidad de un plan', async () => {
    const { fachada, repositorio } = crear();
    repositorio.agregarCatalogo('plan', [
      { nombre: 'categoria', tipo: 'TEXTO', clave: false, requerido: true, maxLong: 50 },
      { nombre: 'periodicidad', tipo: 'TEXTO', clave: false, requerido: true, maxLong: 10 },
    ], []);

    await fachada.elegir('plan');

    expect(fachada.opciones()).toEqual({
      categoria: [{ valor: 'Emprendedor', texto: 'Emprendedor' }, { valor: 'Pyme', texto: 'Pyme' }, { valor: 'Corporativo', texto: 'Corporativo' }],
      periodicidad: [{ valor: 'MENSUAL', texto: 'Mensual' }, { valor: 'ANUAL', texto: 'Anual' }],
    });
  });

  it('deberia listar los catalogos y las filas y columnas del elegido', async () => {
    const { fachada } = crear();
    await fachada.cargarCatalogos();
    expect(fachada.catalogos()).toEqual(['sustento_tributario']);

    await fachada.elegir('sustento_tributario');
    expect(fachada.columnas().map((columna) => columna.nombre)).toEqual(['codigo', 'descripcion', 'activo']);
    expect(fachada.filas.items()).toEqual([CREDITO]);
  });

  it('deberia registrar una fila nueva y recargar el listado', async () => {
    const { fachada } = crear();
    await fachada.elegir('sustento_tributario');

    const guardado = await fachada.guardar({ codigo: '15', descripcion: 'Servicios digitales', activo: 'true' }, false);

    expect(guardado).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_FILA_REGISTRADA);
    expect(fachada.filas.items().map((fila) => fila['codigo'])).toEqual(['01', '15']);
  });

  it('deberia pedir lo obligatorio antes de llamar a la API', async () => {
    const { fachada, repositorio } = crear();
    await fachada.elegir('sustento_tributario');

    const guardado = await fachada.guardar({ codigo: '', descripcion: 'Sin código', activo: 'true' }, false);

    expect(guardado).toBe(false);
    expect(fachada.errorAccion()).toContain('código');
    expect(repositorio.filas.get('sustento_tributario')).toHaveLength(1);
  });

  it('deberia actualizar la descripcion de una fila existente', async () => {
    const { fachada } = crear();
    await fachada.elegir('sustento_tributario');

    await fachada.guardar({ codigo: '01', descripcion: 'Nueva descripción', activo: 'true' }, true);

    expect(fachada.aviso()).toBe(AVISO_FILA_ACTUALIZADA);
    expect(fachada.filas.items()[0]?.['descripcion']).toBe('Nueva descripción');
  });

  it('deberia dar de baja y reactivar una fila por su clave', async () => {
    const { fachada } = crear();
    await fachada.elegir('sustento_tributario');

    await fachada.cambiarEstado(CREDITO);
    expect(fachada.aviso()).toBe(AVISO_FILA_DADA_DE_BAJA);
    expect(fachada.filas.items()[0]?.['activo']).toBe(false);

    await fachada.cambiarEstado({ ...CREDITO, activo: false });
    expect(fachada.aviso()).toBe(AVISO_FILA_REACTIVADA);
    expect(fachada.filas.items()[0]?.['activo']).toBe(true);
  });

  it('deberia mostrar el error de la API cuando quien escribe no es super administrador', async () => {
    const { fachada } = crear(false);
    await fachada.elegir('sustento_tributario');

    const guardado = await fachada.guardar({ codigo: '15', descripcion: 'x', activo: 'true' }, false);

    expect(guardado).toBe(false);
    expect(fachada.errorAccion()).toContain('IDE-403-005');
  });
});
