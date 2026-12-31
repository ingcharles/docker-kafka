import { TestBed } from '@angular/core/testing';
import { crearErrorApi } from '@facturacion-frontend/comun';
import { describe, expect, it } from 'vitest';
import type { Suscripcion } from '../../dominio/suscripciones/interfaces/suscripcion';
import { ERROR_EMPRESA, ERROR_PLAN } from '../../dominio/suscripciones/suscripciones';
import { RepositorioCatalogosSriEnMemoria, RepositorioEmpresasEnMemoria, RepositorioSuscripcionesEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS, REPOSITORIO_SUSCRIPCIONES, SHELL } from '../puertos';
import { AVISO_PAGO_REGISTRADO, FachadaSuscripciones } from './fachada-suscripciones';

const NUEVA = { ruc: '1790012345001', establecimiento: '', planCodigo: 'PYME', compradorRazonSocial: 'Cliente', compradorDireccion: '', compradorCorreo: '' };
const PENDIENTE: Suscripcion = {
  id: '1', ruc: NUEVA.ruc, establecimiento: null, planDescripcion: 'Pyme', comprobantesIncluidos: 500, consumidos: 0,
  total: 23, saldo: 23, estado: 'PENDIENTE_PAGO', vigenteDesde: null, vigenteHasta: null, compradorRazonSocial: 'Cliente',
};
const PAGO = { formaPago: '20', valor: '23', valorRetenido: '', referencia: '', pagadoEn: '' };

async function registrarEmpresas(empresas: RepositorioEmpresasEnMemoria, cantidad: number): Promise<void> {
  for (let numero = 0; numero < cantidad; numero++) {
    await empresas.crear({
      ruc: `17900000${String(numero).padStart(2, '0')}001`, razonSocial: `Empresa ${numero}`, nombreComercial: '', direccionMatriz: 'Quito',
      obligadoContabilidad: false, ambiente: '1',
    });
  }
}

function crear() {
  const empresas = new RepositorioEmpresasEnMemoria();
  const repositorio = new RepositorioSuscripcionesEnMemoria();
  const catalogos = new RepositorioCatalogosSriEnMemoria();
  catalogos.agregarCatalogo('plan', [], [
    { codigo: 'PYME', descripcion: 'Pyme mensual', categoria: 'Pyme', activo: true },
    { codigo: 'VIEJO', descripcion: 'Retirado', categoria: 'Pyme', activo: false },
  ]);
  TestBed.configureTestingModule({
    providers: [
      FachadaSuscripciones,
      { provide: REPOSITORIO_SUSCRIPCIONES, useValue: repositorio },
      { provide: REPOSITORIO_EMPRESAS, useValue: empresas },
      { provide: REPOSITORIO_CATALOGOS_SRI, useValue: catalogos },
      { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaSuscripciones), repositorio, empresas };
}

describe('FachadaSuscripciones', () => {
  it('deberia ofrecer solo los planes activos con su categoria', async () => {
    const { fachada } = crear();
    await fachada.planes.cargar();
    expect(fachada.planes.opciones()).toEqual([{ valor: 'PYME', texto: 'Pyme · Pyme mensual' }]);
  });

  it('deberia traer las empresas de diez en diez', async () => {
    const { fachada, empresas } = crear();
    await registrarEmpresas(empresas, 25);

    await fachada.cargarEmpresas();
    expect(fachada.empresas()).toHaveLength(10);
    await fachada.cargarMasEmpresas();
    await fachada.cargarMasEmpresas();

    expect(fachada.empresas()).toHaveLength(25);
    expect(fachada.hayMasEmpresas()).toBe(false);
  });

  it('deberia pedir paginas hasta tener la empresa ya elegida', async () => {
    const { fachada, empresas } = crear();
    await registrarEmpresas(empresas, 25);
    await fachada.cargarEmpresas();

    await fachada.cargarHastaEmpresa('1790000015001');

    expect(fachada.empresas()).toHaveLength(20);
  });

  it('deberia guardar el error de una pagina sin perder las anteriores', async () => {
    const { fachada, empresas } = crear();
    await registrarEmpresas(empresas, 15);
    await fachada.cargarEmpresas();
    empresas.listar = () => Promise.reject(crearErrorApi(503, { codigo: 'GEN-503', message: 'Sin conexión' }));

    await fachada.cargarMasEmpresas();

    expect(fachada.errorEmpresas()).toContain('Sin conexión');
    expect(fachada.empresas()).toHaveLength(10);
    expect(fachada.cargandoEmpresas()).toBe(false);
  });

  it('deberia ofrecer los establecimientos de la empresa elegida', async () => {
    const { fachada, repositorio } = crear();
    repositorio.establecimientos[NUEVA.ruc] = ['001', '002'];
    await fachada.cargarEstablecimientos(NUEVA.ruc);
    expect(fachada.establecimientos()).toEqual(['001', '002']);
    await fachada.cargarEstablecimientos('');
    expect(fachada.establecimientos()).toEqual([]);
  });

  it('deberia descartar la respuesta de una empresa que ya no esta elegida', async () => {
    const { fachada, repositorio } = crear();
    repositorio.establecimientos[NUEVA.ruc] = ['001'];
    repositorio.establecimientos['1792222222001'] = ['003'];
    const primera = fachada.cargarEstablecimientos(NUEVA.ruc);
    await fachada.cargarEstablecimientos('1792222222001');
    await primera;
    expect(fachada.establecimientos()).toEqual(['003']);
  });

  it('deberia crear una suscripcion para toda la empresa sin establecimiento', async () => {
    const { fachada, repositorio } = crear();
    expect(await fachada.crear(NUEVA)).toBe(true);
    expect(repositorio.creadas).toEqual([NUEVA]);
  });

  it('deberia no llamar a la API sin empresa ni plan', async () => {
    const { fachada, repositorio } = crear();
    expect(await fachada.crear({ ...NUEVA, ruc: '', planCodigo: '' })).toBe(false);
    expect(repositorio.creadas).toEqual([]);
    expect(fachada.errorAccion()).toContain(ERROR_EMPRESA);
    expect(fachada.errorAccion()).toContain(ERROR_PLAN);
  });

  it('deberia registrar el pago y recargar la lista', async () => {
    const { fachada, repositorio } = crear();
    repositorio.suscripciones.push(PENDIENTE);
    expect(await fachada.registrarPago(PENDIENTE, PAGO)).toBe(true);
    expect(repositorio.pagos).toEqual([PAGO]);
    expect(fachada.aviso()).toBe(AVISO_PAGO_REGISTRADO);
    expect(fachada.listado.pagina()?.items).toEqual([PENDIENTE]);
  });

  it('deberia no registrar un pago mayor que el saldo', async () => {
    const { fachada, repositorio } = crear();
    expect(await fachada.registrarPago(PENDIENTE, { ...PAGO, valor: '30' })).toBe(false);
    expect(repositorio.pagos).toEqual([]);
  });

  it('deberia listar los pagos de la suscripcion', async () => {
    const { fachada, repositorio } = crear();
    await repositorio.registrarPago('1', PAGO);
    await fachada.pagos.aplicarFiltros({ suscripcionId: '1' });
    expect(fachada.pagos.pagina()?.total).toBe(1);
  });
});
