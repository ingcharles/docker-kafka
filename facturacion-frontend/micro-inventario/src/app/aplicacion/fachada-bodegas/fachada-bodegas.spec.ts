import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { ERROR_CODIGO_BODEGA, ERROR_DESACTIVAR_PRINCIPAL } from '../../dominio/bodega/bodega';
import { BodegasEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { ESCRITURA_BODEGAS, LECTURA_BODEGAS, SHELL } from '../puertos';
import { AVISO_BODEGA_CAMBIADA, AVISO_BODEGA_CREADA, FachadaBodegas } from './fachada-bodegas';

const DATOS = { codigo: '001', nombre: 'Matriz', direccion: '', activa: true, esPrincipal: false };

function crear(permisos: readonly string[] = ['inventario:write']) {
  const bodegas = new BodegasEnMemoria();
  TestBed.configureTestingModule({
    providers: [
      FachadaBodegas,
      { provide: LECTURA_BODEGAS, useValue: bodegas },
      { provide: ESCRITURA_BODEGAS, useValue: bodegas },
      { provide: SHELL, useValue: new ShellEnMemoria(permisos) },
    ],
  });
  return { fachada: TestBed.inject(FachadaBodegas), bodegas };
}

describe('FachadaBodegas', () => {
  it('deberia crear una bodega y volver a leer el listado', async () => {
    const { fachada, bodegas } = crear();
    await fachada.cargar();
    expect(fachada.bodegas.items()).toEqual([]);

    expect(await fachada.crear(DATOS)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_BODEGA_CREADA);
    expect(bodegas.creadas).toEqual([DATOS]);
    expect(fachada.bodegas.items()).toHaveLength(1);
  });

  it('deberia pasar la principal a otra bodega al actualizar', async () => {
    const { fachada } = crear();
    await fachada.crear(DATOS);
    await fachada.crear({ ...DATOS, codigo: '002', nombre: 'Sucursal' });
    const [primera, segunda] = fachada.bodegas.items();

    expect(await fachada.actualizar(segunda.id, { ...DATOS, codigo: '002', nombre: 'Sucursal', esPrincipal: true })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_BODEGA_CAMBIADA);
    const principales = fachada.bodegas.items().filter((bodega) => bodega.esPrincipal).map((bodega) => bodega.id);
    expect(principales).toEqual([segunda.id]);
    expect(principales).not.toContain(primera.id);
  });

  it('deberia validar sin llamar a la API', async () => {
    const { fachada, bodegas } = crear();
    expect(await fachada.crear({ ...DATOS, codigo: '' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_CODIGO_BODEGA);
    expect(await fachada.actualizar('x', { ...DATOS, esPrincipal: true, activa: false })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_DESACTIVAR_PRINCIPAL);
    expect(bodegas.creadas).toEqual([]);
  });

  it('deberia filtrar por estado y mostrar el error de carga en la tabla', async () => {
    const { fachada, bodegas } = crear();
    await fachada.filtrar({ activa: true });
    expect(bodegas.ultimosFiltros).toEqual({ activa: true });

    bodegas.listar = () => Promise.reject(new ErrorApi(500, 'INV-500', 'Falla'));
    await fachada.cargar();
    expect(fachada.bodegas.error()).toBe('Falla (INV-500)');
  });

  it('no deberia dar permiso de escritura con solo lectura', async () => {
    const { fachada } = crear(['inventario:read']);
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(false);
  });
});
