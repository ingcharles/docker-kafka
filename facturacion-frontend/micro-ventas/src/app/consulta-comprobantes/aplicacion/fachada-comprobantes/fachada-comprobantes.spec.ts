import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { CatalogoEstadosComprobanteEnMemoria, CatalogoTiposComprobanteEnMemoria, ComprobantesEnMemoria, ShellEnMemoria, crearComprobante } from '../dobles-en-memoria';
import { ACCIONES_COMPROBANTE, CATALOGO_ESTADOS_COMPROBANTE, CATALOGO_TIPOS_COMPROBANTE, DESCARGA_COMPROBANTES, LECTURA_COMPROBANTES, SHELL } from '../puertos';
import { AVISO_SIN_CORREOS_FALLIDOS, FachadaComprobantes, LIMITE_REENVIO_MASIVO, armarAvisoReenvioMasivo } from './fachada-comprobantes';

function crear() {
  const comprobantes = new ComprobantesEnMemoria();
  const shell = new ShellEnMemoria(['consulta-comprobantes:read']);
  TestBed.configureTestingModule({
    providers: [
      FachadaComprobantes,
      { provide: LECTURA_COMPROBANTES, useValue: comprobantes },
      { provide: DESCARGA_COMPROBANTES, useValue: comprobantes },
      { provide: ACCIONES_COMPROBANTE, useValue: comprobantes },
      { provide: SHELL, useValue: shell },
      { provide: CATALOGO_ESTADOS_COMPROBANTE, useValue: new CatalogoEstadosComprobanteEnMemoria() },      { provide: CATALOGO_TIPOS_COMPROBANTE, useValue: new CatalogoTiposComprobanteEnMemoria([{ valor: 'FACTURA', texto: 'Factura' }]) },
    ],
  });
  return { fachada: TestBed.inject(FachadaComprobantes), comprobantes, shell };
}

describe('FachadaComprobantes', () => {
  it('deberia ofrecer los tipos de comprobante que trae el catalogo de la base', async () => {
    const { fachada } = crear();
    await fachada.tiposComprobante.cargar();
    expect(fachada.tiposComprobante.opciones()).toEqual([{ valor: 'FACTURA', texto: 'Factura' }]);
  });

  it('deberia listar y filtrar en la API', async () => {
    const { fachada, comprobantes } = crear();
    await fachada.cargar();
    expect(fachada.comprobantes.items()).toHaveLength(2);
    await fachada.filtrar({ estado: 'NO_AUTORIZADO', desde: '2026-12-01' });
    expect(comprobantes.ultimosFiltros).toEqual({ estado: 'NO_AUTORIZADO', desde: '2026-12-01' });
    expect(fachada.comprobantes.items().map((c) => c.id)).toEqual(['2']);
  });

  it('deberia reenviar en masa los correos fallidos y decir cuántos se mandaron', async () => {
    const { fachada, comprobantes } = crear();
    comprobantes.fallidos = 3;
    expect(await fachada.reenviarCorreosFallidos()).toBe(true);
    expect(comprobantes.llamadas).toContain(`correos-fallidos:${LIMITE_REENVIO_MASIVO}`);
    expect(fachada.aviso()).toBe(armarAvisoReenvioMasivo(3));
    comprobantes.fallidos = 0;
    await fachada.reenviarCorreosFallidos();
    expect(fachada.aviso()).toBe(AVISO_SIN_CORREOS_FALLIDOS);
  });

  it('deberia abrir el detalle dentro del micro', () => {
    const { fachada, shell } = crear();
    fachada.abrir(crearComprobante('9'));
    expect(shell.navegaciones).toEqual(['comprobantes/9']);
  });

  it('deberia descargar el XML de la etapa que corresponde y el RIDE', async () => {
    const { fachada, comprobantes } = crear();
    expect((await fachada.descargarXml(crearComprobante('1')))?.nombre).toBe('1.xml');
    await fachada.descargarXml(crearComprobante('2', { estado: 'FIRMA_FALLIDA' }));
    await fachada.descargarRide(crearComprobante('1'));
    expect(comprobantes.llamadas).toEqual(['xml:1:autorizado', 'xml:2:generado', 'ride:1']);
  });

  it('deberia mostrar el error de una descarga fallida', async () => {
    const { fachada, comprobantes } = crear();
    comprobantes.descargarRide = () => Promise.reject(new ErrorApi(404, 'COMP-404', 'Sin RIDE'));
    expect(await fachada.descargarRide(crearComprobante('1'))).toBeNull();
    expect(fachada.errorAccion()).toBe('Sin RIDE (COMP-404)');
  });
});
