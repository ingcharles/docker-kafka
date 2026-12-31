import { TestBed } from '@angular/core/testing';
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

function crear() {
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
      { provide: REPOSITORIO_EMPRESAS, useValue: new RepositorioEmpresasEnMemoria() },
      { provide: REPOSITORIO_CATALOGOS_SRI, useValue: catalogos },
      { provide: SHELL, useValue: new ShellEnMemoria(['super-administracion:*']) },
    ],
  });
  return { fachada: TestBed.inject(FachadaSuscripciones), repositorio };
}

describe('FachadaSuscripciones', () => {
  it('deberia ofrecer solo los planes activos con su categoria', async () => {
    const { fachada } = crear();
    await fachada.planes.cargar();
    expect(fachada.planes.opciones()).toEqual([{ valor: 'PYME', texto: 'Pyme · Pyme mensual' }]);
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
