import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import { ERROR_PRECIO } from '../../dominio/item/item';
import type { DatosItem } from '../../dominio/item/interfaces/datos-item';
import {
  BodegasEnMemoria, CatalogoTiposItemEnMemoria, CatalogoUnidadesMedidaEnMemoria, CategoriasEnMemoria, EmpresaActivaEnMemoria, ItemsEnMemoria, ShellEnMemoria, TarifasEnMemoria, crearBodega, crearItem,
} from '../dobles-en-memoria';
import { CATALOGO_TARIFAS, CATALOGO_TIPOS_ITEM, CATALOGO_UNIDADES_MEDIDA, EMPRESA_ACTIVA, ESCRITURA_ITEMS, LECTURA_BODEGAS, LECTURA_CATEGORIAS, LECTURA_ITEMS, SHELL } from '../puertos';
import { AVISO_ITEM_CAMBIADO, AVISO_ITEM_CREADO, ERROR_SIN_EMPRESA, FachadaItems } from './fachada-items';

const TARIFA = { impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: '15%', tarifa: 15 };
const ACTIVA: Categoria = { id: 'cat-1', nombre: 'Bebidas', categoriaPadreId: null, descripcion: null, activa: true, creadoEn: '' };
const UNIDADES = [{ valor: 'UNIDAD', texto: 'Unidad' }, { valor: 'HORA', texto: 'Hora' }];
const INACTIVA: Categoria = { ...ACTIVA, id: 'cat-2', activa: false };
const NUEVO: DatosItem = {
  tipo: 'SERVICIO', codigoPrincipal: 'S-1', codigoAuxiliar: '', descripcion: 'Soporte', precioUnitario: 30, unidadMedida: '',
  categoriaId: null, stockMinimo: null, activo: true, codigoPorcentajeIva: '4', codigoIce: '', codigoIrbpnr: '', bodegaId: '', cantidadInicial: null,
  costoInicial: null,
};

function crear(ruc: string | null = '1722039953001') {
  const items = new ItemsEnMemoria([crearItem('1'), crearItem('2', { tipo: 'SERVICIO' })]);
  TestBed.configureTestingModule({
    providers: [
      FachadaItems,
      { provide: LECTURA_ITEMS, useValue: items },
      { provide: ESCRITURA_ITEMS, useValue: items },
      { provide: LECTURA_BODEGAS, useValue: new BodegasEnMemoria([crearBodega('b-1', { esPrincipal: true }), crearBodega('b-2', { activa: false })]) },
      { provide: LECTURA_CATEGORIAS, useValue: new CategoriasEnMemoria([ACTIVA, INACTIVA]) },
      { provide: CATALOGO_TARIFAS, useValue: new TarifasEnMemoria([TARIFA]) },
      { provide: CATALOGO_UNIDADES_MEDIDA, useValue: new CatalogoUnidadesMedidaEnMemoria(UNIDADES) },
      { provide: CATALOGO_TIPOS_ITEM, useValue: new CatalogoTiposItemEnMemoria() },
      { provide: EMPRESA_ACTIVA, useValue: new EmpresaActivaEnMemoria(ruc) },
      { provide: SHELL, useValue: new ShellEnMemoria(['inventario:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaItems), items };
}

describe('FachadaItems', () => {
  it('deberia cargar los items, las tarifas y solo las categorias activas', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.items.items()).toHaveLength(2);
    expect(fachada.tarifas()).toEqual([TARIFA]);
    expect(fachada.categoriasActivas()).toEqual([ACTIVA]);
    expect(fachada.unidadesMedida.opciones()).toEqual(UNIDADES);
  });

  it('deberia ofrecer solo las bodegas activas para la existencia inicial', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.bodegasActivas().map((bodega) => bodega.id)).toEqual(['b-1']);
  });

  it('deberia mostrar el error del catalogo de tarifas y el del listado por separado', async () => {
    const { fachada, items } = crear();
    const tarifas = TestBed.inject(CATALOGO_TARIFAS);
    tarifas.listarVigentes = () => Promise.reject(new ErrorApi(503, 'COMP-503', 'Catálogo caído'));
    items.listar = () => Promise.reject(new ErrorApi(500, 'INV-500', 'Falla'));
    await fachada.cargar();
    expect(fachada.errorCarga()).toBe('Catálogo caído (COMP-503)');
    expect(fachada.items.error()).toBe('Falla (INV-500)');
  });

  it('deberia filtrar en la API', async () => {
    const { fachada, items } = crear();
    await fachada.filtrar({ tipo: 'SERVICIO' });
    expect(items.ultimosFiltros).toEqual({ tipo: 'SERVICIO' });
    expect(fachada.items.items().map((i) => i.id)).toEqual(['2']);
  });

  it('deberia crear el item con el RUC de la empresa activa', async () => {
    const { fachada, items } = crear();
    expect(await fachada.crear(NUEVO)).toBe(true);
    expect(items.creados).toEqual([{ ruc: '1722039953001', datos: NUEVO }]);
    expect(fachada.aviso()).toBe(AVISO_ITEM_CREADO);
    expect(fachada.items.items()).toHaveLength(3);
  });

  it('no deberia crear sin empresa activa ni con datos invalidos', async () => {
    const sinEmpresa = crear(null);
    expect(await sinEmpresa.fachada.crear(NUEVO)).toBe(false);
    expect(sinEmpresa.fachada.errorAccion()).toBe(ERROR_SIN_EMPRESA);
    expect(await sinEmpresa.fachada.crear({ ...NUEVO, precioUnitario: 0 })).toBe(false);
    expect(sinEmpresa.fachada.errorAccion()).toContain(ERROR_PRECIO);
    expect(sinEmpresa.items.creados).toEqual([]);
  });

  it('deberia actualizar y volver a leer la pagina', async () => {
    const { fachada, items } = crear();
    await fachada.cargar();
    expect(await fachada.actualizar('1', { ...NUEVO, descripcion: 'Teclado nuevo' })).toBe(true);
    expect(items.cambios).toHaveLength(1);
    expect(fachada.aviso()).toBe(AVISO_ITEM_CAMBIADO);
    expect(fachada.items.items()[0].descripcion).toBe('Teclado nuevo');
    expect(await fachada.actualizar('1', { ...NUEVO, codigoPorcentajeIva: '' })).toBe(false);
  });
});
