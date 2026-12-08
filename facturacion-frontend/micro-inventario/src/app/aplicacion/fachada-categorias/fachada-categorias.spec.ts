import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { ERROR_NOMBRE_CATEGORIA } from '../../dominio/categoria/categoria';
import { CategoriasEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { ESCRITURA_CATEGORIAS, LECTURA_CATEGORIAS, SHELL } from '../puertos';
import { AVISO_CATEGORIA_CAMBIADA, AVISO_CATEGORIA_CREADA, FachadaCategorias } from './fachada-categorias';

const DATOS = { nombre: 'Bebidas', tipo: 'PRODUCTO' as const, descripcion: '', activa: true };

function crear() {
  const categorias = new CategoriasEnMemoria();
  TestBed.configureTestingModule({
    providers: [
      FachadaCategorias,
      { provide: LECTURA_CATEGORIAS, useValue: categorias },
      { provide: ESCRITURA_CATEGORIAS, useValue: categorias },
      { provide: SHELL, useValue: new ShellEnMemoria(['inventario:read']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaCategorias), categorias };
}

describe('FachadaCategorias', () => {
  it('deberia crear, cambiar y filtrar categorias', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.categorias.items()).toEqual([]);

    expect(await fachada.crear(DATOS)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CATEGORIA_CREADA);
    const creada = fachada.categorias.items()[0];

    expect(await fachada.actualizar(creada.id, { ...DATOS, activa: false })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CATEGORIA_CAMBIADA);

    await fachada.filtrar({ activa: true });
    expect(fachada.categorias.items()).toEqual([]);
  });

  it('deberia validar el nombre y mostrar errores de carga', async () => {
    const { fachada, categorias } = crear();
    expect(await fachada.crear({ ...DATOS, nombre: '' })).toBe(false);
    expect(await fachada.actualizar('x', { ...DATOS, nombre: '' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_NOMBRE_CATEGORIA);

    categorias.listar = () => Promise.reject(new ErrorApi(500, 'INV-500', 'Falla'));
    await fachada.cargar();
    expect(fachada.categorias.error()).toBe('Falla (INV-500)');
  });

  it('no deberia dar permiso de escritura con solo lectura', async () => {
    const { fachada } = crear();
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(false);
  });
});
