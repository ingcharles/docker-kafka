import { TestBed } from '@angular/core/testing';
import { ERROR_COLOR, ERROR_RAZON_SOCIAL } from '../../dominio/empresa/empresa';
import type { DatosEmpresa } from '../../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { EmpresaActiva } from '../empresa-activa/empresa-activa';
import { CatalogoEnMemoria, RepositorioEmpresaEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { CATALOGO_AMBIENTES, CATALOGO_COLORES_INTERFAZ, CATALOGO_ANCHOS_TICKET, CATALOGO_COLORES_RIDE, CATALOGO_REGIMENES_RIMPE, REPOSITORIO_EMPRESA, SHELL } from '../puertos';
import { AVISO_EMPRESA_GUARDADA, ERROR_SIN_EMPRESA, FachadaEmpresa } from './fachada-empresa';

const DATOS: DatosEmpresa = {
  razonSocial: 'PRUEBA CLIENTES', nombreComercial: 'Prueba', direccionMatriz: 'QUITO', obligadoContabilidad: false,
  contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
  numeroResolucionGranContribuyente: null, agenteRetencion: null, regimenRimpe: null, ambiente: 'PRUEBAS', establecimientoDefecto: '001', puntoEmisionDefecto: '001', activo: true,
};
const EMPRESA: Empresa = { id: 'emp-1', ruc: '1710034065001', tieneLogo: false, logoTipo: null, logoTamano: null, ...DATOS };
const AMBIENTES = [{ valor: 'PRUEBAS', texto: 'Pruebas' }, { valor: 'PRODUCCION', texto: 'Producción' }];
const REGIMENES = [{ valor: 'RIMPE', texto: 'RIMPE emprendedor' }];

function crear(empresa: Empresa | null = EMPRESA, permisos: readonly string[] = ['configuracion-empresa:write']) {
  const repositorio = new RepositorioEmpresaEnMemoria(empresa);
  const shell = new ShellEnMemoria(permisos);
  TestBed.configureTestingModule({
    providers: [
      FachadaEmpresa,
      EmpresaActiva,
      { provide: REPOSITORIO_EMPRESA, useValue: repositorio },
      { provide: CATALOGO_AMBIENTES, useValue: new CatalogoEnMemoria(AMBIENTES) },
      { provide: CATALOGO_REGIMENES_RIMPE, useValue: new CatalogoEnMemoria(REGIMENES) },
      { provide: CATALOGO_COLORES_RIDE, useValue: new CatalogoEnMemoria() },
      { provide: CATALOGO_ANCHOS_TICKET, useValue: new CatalogoEnMemoria() },
      { provide: CATALOGO_COLORES_INTERFAZ, useValue: new CatalogoEnMemoria() },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaEmpresa), repositorio, shell };
}

describe('FachadaEmpresa', () => {
  it('deberia cargar los ambientes y regimenes RIMPE del catalogo', async () => {
    const { fachada } = crear();

    await fachada.cargar();
    await Promise.resolve();

    expect(fachada.ambientes.opciones()).toEqual(AMBIENTES);
    expect(fachada.regimenes.opciones()).toEqual(REGIMENES);
  });

  it('deberia cargar la empresa activa y su color', async () => {
    const { fachada, repositorio } = crear();
    repositorio.color = '#1a73e8';

    await fachada.cargar();

    expect(fachada.empresa()).toEqual(EMPRESA);
    expect(fachada.color()).toBe('#1a73e8');
    expect(fachada.errorCarga()).toBeUndefined();
  });

  it('deberia avisar cuando no hay empresa activa', async () => {
    const { fachada } = crear(null);
    await fachada.cargar();
    expect(fachada.errorCarga()).toBe(ERROR_SIN_EMPRESA);
  });

  it('deberia guardar los cambios y el color y volver a leer', async () => {
    const { fachada, repositorio, shell } = crear();
    await fachada.cargar();
    const datos = DATOS;

    const guardado = await fachada.guardar({ ...datos, razonSocial: 'NUEVA RAZON' }, '#112233', 'VERDE', '58');

    expect(guardado).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_EMPRESA_GUARDADA);
    expect(repositorio.cambios[0].razonSocial).toBe('NUEVA RAZON');
    expect(fachada.empresa()?.razonSocial).toBe('NUEVA RAZON');
    expect(fachada.color()).toBe('#112233');
    expect(fachada.colorInterfaz()).toBe('VERDE');
    expect(fachada.anchoTicket()).toBe('58');
    expect(shell.avisosDeApariencia).toBe(1);
  });

  it('deberia rechazar datos invalidos sin llamar a la API', async () => {
    const { fachada, repositorio } = crear();
    await fachada.cargar();
    const datos = DATOS;

    expect(await fachada.guardar({ ...datos, razonSocial: '' }, 'rojo', '')).toBe(false);

    expect(fachada.errorAccion()).toContain(ERROR_RAZON_SOCIAL);
    expect(fachada.errorAccion()).toContain(ERROR_COLOR);
    expect(repositorio.cambios).toEqual([]);
  });

  it('deberia negarse a guardar sin empresa activa', async () => {
    const { fachada } = crear(null);
    await fachada.cargar();
    const datos = DATOS;
    expect(await fachada.guardar(datos, '', '')).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_EMPRESA);
  });

  it('deberia permitir escribir solo con el permiso de escritura', async () => {
    const con = crear();
    await con.fachada.cargarPermisos();
    expect(con.fachada.puedeEscribir()).toBe(true);
  });
});

describe('FachadaEmpresa sin permiso', () => {
  it('no deberia permitir escribir con solo lectura', async () => {
    const { fachada } = crear(EMPRESA, ['configuracion-empresa:read']);
    await fachada.cargarPermisos();
    expect(fachada.puedeEscribir()).toBe(false);
  });
});
