import { TestBed } from '@angular/core/testing';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { ERROR_CODIGO } from '../../dominio/establecimiento/establecimiento';
import type { Establecimiento } from '../../dominio/establecimiento/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/establecimiento/interfaces/punto-emision';
import { EmpresaActiva } from '../empresa-activa/empresa-activa';
import { CatalogoTiposEstablecimientoEnMemoria, RepositorioEmpresaEnMemoria, RepositorioEstablecimientosEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { CATALOGO_TIPOS_ESTABLECIMIENTO, REPOSITORIO_EMPRESA, REPOSITORIO_ESTABLECIMIENTOS, SHELL } from '../puertos';
import { AVISO_ESTABLECIMIENTO_CAMBIADO, AVISO_ESTABLECIMIENTO_CREADO, AVISO_PUNTO_CREADO, ERROR_SIN_EMPRESA, FachadaEstablecimientos } from './fachada-establecimientos';

const EMPRESA = { id: 'emp-1', ruc: '1710034065001' } as Empresa;
const MATRIZ: Establecimiento = { id: 'e-0', codigo: '001', direccion: 'QUITO', tipo: 'MATRIZ', activo: true };
const PUNTO: PuntoEmision = { id: 'p-0', codigo: '001', descripcion: 'Caja 1', activo: true };

function crear(empresa: Empresa | null = EMPRESA) {
  const repositorio = new RepositorioEstablecimientosEnMemoria([MATRIZ], { 'e-0': [PUNTO] });
  TestBed.configureTestingModule({
    providers: [
      FachadaEstablecimientos,
      EmpresaActiva,
      { provide: REPOSITORIO_EMPRESA, useValue: new RepositorioEmpresaEnMemoria(empresa) },
      { provide: REPOSITORIO_ESTABLECIMIENTOS, useValue: repositorio },
      { provide: CATALOGO_TIPOS_ESTABLECIMIENTO, useValue: new CatalogoTiposEstablecimientoEnMemoria() },
      { provide: SHELL, useValue: new ShellEnMemoria(['configuracion-empresa:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaEstablecimientos), repositorio };
}

describe('FachadaEstablecimientos', () => {
  it('deberia listar los establecimientos y los puntos del elegido', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.establecimientos.items()).toEqual([MATRIZ]);

    await fachada.elegirEstablecimiento(MATRIZ);
    expect(fachada.puntos.items()).toEqual([PUNTO]);

    fachada.cerrarEstablecimiento();
    expect(fachada.establecimientoElegido()).toBeNull();
  });

  it('deberia avisar si no hay empresa activa', async () => {
    const { fachada } = crear(null);
    await fachada.cargar();
    expect(fachada.errorCarga()).toBe(ERROR_SIN_EMPRESA);
  });

  it('deberia crear un establecimiento y volver a leer', async () => {
    const { fachada, repositorio } = crear();
    await fachada.cargar();

    const creado = await fachada.crearEstablecimiento({ codigo: '002', direccion: 'Cuenca', tipo: 'SUCURSAL', activo: true });

    expect(creado).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_ESTABLECIMIENTO_CREADO);
    expect(repositorio.creados).toHaveLength(1);
    expect(fachada.establecimientos.items().map((e) => e.codigo)).toEqual(['001', '002']);
  });

  it('deberia rechazar un codigo invalido sin llamar a la API', async () => {
    const { fachada, repositorio } = crear();
    await fachada.cargar();
    expect(await fachada.crearEstablecimiento({ codigo: '2', direccion: 'Cuenca', tipo: 'SUCURSAL', activo: true })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_CODIGO);
    expect(repositorio.creados).toEqual([]);
  });

  it('deberia cambiar un establecimiento', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    const cambiado = await fachada.cambiarEstablecimiento('e-0', { ...MATRIZ, direccion: 'GUAYAQUIL' });
    expect(cambiado).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_ESTABLECIMIENTO_CAMBIADO);
    expect(fachada.establecimientos.items()[0].direccion).toBe('GUAYAQUIL');
  });

  it('deberia crear y cambiar puntos de emision del establecimiento elegido', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    await fachada.elegirEstablecimiento(MATRIZ);

    expect(await fachada.crearPunto({ codigo: '002', descripcion: 'Caja 2', activo: true })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_PUNTO_CREADO);
    expect(fachada.puntos.items()).toHaveLength(2);

    expect(await fachada.cambiarPunto('p-0', { codigo: '001', descripcion: 'Principal', activo: false })).toBe(true);
    expect(fachada.puntos.items()[0]).toMatchObject({ descripcion: 'Principal', activo: false });
  });

  it('no deberia crear un punto sin establecimiento elegido', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(await fachada.crearPunto({ codigo: '002', descripcion: '', activo: true })).toBe(false);
    expect(await fachada.cambiarPunto('p-0', { codigo: '001', descripcion: '', activo: true })).toBe(false);
  });
});
