import { TestBed } from '@angular/core/testing';
import { ErrorApi } from '@facturacion-frontend/comun';
import { ERROR_ASUNTO_OBLIGATORIO } from '../../dominio/plantilla/plantilla';
import type { VersionPlantilla } from '../../dominio/plantilla/interfaces/version-plantilla';
import { CatalogoTiposComprobanteEnMemoria, PlantillasEnMemoria, ShellEnMemoria, crearPlantilla } from '../dobles-en-memoria';
import { CATALOGO_TIPOS_COMPROBANTE, ESCRITURA_PLANTILLAS, LECTURA_PLANTILLAS, SHELL } from '../puertos';
import { AVISO_ELIMINADA, AVISO_GUARDADA, AVISO_POR_DEFECTO_CARGADA, AVISO_VERSION_CARGADA, FachadaPlantillas } from './fachada-plantillas';

const VARIABLE = { nombre: 'numero', marcador: '{{numero}}', descripcion: 'Número del comprobante' };
const DATOS = { asunto: 'Nuevo asunto', cuerpoHtml: '<p>{{numero}}</p>', cuerpoTexto: '', activa: true };

function crear(permisos: readonly string[] = ['plantillas-correo:*']) {
  const plantillas = new PlantillasEnMemoria([crearPlantilla('FACTURA', 3)], [VARIABLE]);
  TestBed.configureTestingModule({
    providers: [
      FachadaPlantillas,
      { provide: LECTURA_PLANTILLAS, useValue: plantillas },
      { provide: ESCRITURA_PLANTILLAS, useValue: plantillas },
      { provide: SHELL, useValue: new ShellEnMemoria(permisos) },
      { provide: CATALOGO_TIPOS_COMPROBANTE, useValue: new CatalogoTiposComprobanteEnMemoria([{ valor: 'FACTURA', texto: 'Factura' }]) },
    ],
  });
  return { fachada: TestBed.inject(FachadaPlantillas), plantillas };
}

describe('FachadaPlantillas', () => {
  it('deberia ofrecer los tipos del catalogo de la base y la plantilla generica', async () => {
    const { fachada } = crear();
    await fachada.tiposPlantilla.cargar();
    expect(fachada.tiposPlantilla.opciones().map((opcion) => opcion.valor)).toEqual(['FACTURA', 'GENERICO']);
    expect(fachada.tiposPlantilla.obtenerTexto('FACTURA')).toBe('Factura');
  });

  it('deberia listar las plantillas propias y las variables', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.plantillas.items().map((p) => p.tipoComprobante)).toEqual(['FACTURA']);
    expect(fachada.variables()).toEqual([VARIABLE]);
    expect(fachada.errorCarga()).toBeUndefined();
  });

  it('deberia mostrar el error de carga con su codigo', async () => {
    const { fachada, plantillas } = crear();
    plantillas.listarVariables = () => Promise.reject(new ErrorApi(500, 'NOT-500', 'Falla'));
    await fachada.cargar();
    expect(fachada.errorCarga()).toBe('Falla (NOT-500)');
  });

  it('deberia saber si puede escribir', async () => {
    const lector = crear(['plantillas-correo:read']).fachada;
    await lector.cargarPermisos();
    expect(lector.puedeEscribir()).toBe(false);
  });

  it('deberia abrir la plantilla propia en el editor', async () => {
    const { fachada } = crear();
    await fachada.abrirEditor('FACTURA');
    expect(fachada.edicion()).toMatchObject({ tipo: 'FACTURA', nueva: false, version: 3, datos: { asunto: 'Asunto FACTURA' } });
  });

  it('deberia partir de la plantilla por defecto si el tipo no tiene propia', async () => {
    const { fachada } = crear();
    await fachada.abrirEditor('RETENCION');
    expect(fachada.edicion()).toMatchObject({ tipo: 'RETENCION', nueva: true, version: null, datos: { asunto: 'Por defecto RETENCION' } });
  });

  it('deberia avisar si no puede abrir el editor', async () => {
    const { fachada, plantillas } = crear();
    plantillas.obtener = () => Promise.reject(new ErrorApi(500, 'NOT-500', 'Falla'));
    await fachada.abrirEditor('FACTURA');
    expect(fachada.edicion()).toBeNull();
    expect(fachada.errorAccion()).toBe('Falla (NOT-500)');
    expect(fachada.ocupado()).toBe(false);
  });

  it('deberia cargar la plantilla por defecto en el editor sin guardar', async () => {
    const { fachada, plantillas } = crear();
    await fachada.cargarPorDefecto();
    expect(fachada.aviso()).toBeUndefined();

    await fachada.abrirEditor('FACTURA');
    await fachada.cargarPorDefecto();
    expect(fachada.edicion()?.datos.asunto).toBe('Por defecto FACTURA');
    expect(fachada.aviso()).toBe(AVISO_POR_DEFECTO_CARGADA);
    expect(plantillas.guardadas).toEqual([]);
  });

  it('deberia armar la vista previa y mostrar el error de la API', async () => {
    const { fachada, plantillas } = crear();
    expect(await fachada.armarVistaPrevia(DATOS)).toBe(false);

    await fachada.abrirEditor('FACTURA');
    expect(await fachada.armarVistaPrevia(DATOS)).toBe(true);
    expect(fachada.vistaPrevia()?.asunto).toBe('Nuevo asunto');

    plantillas.errorVistaPrevia = new ErrorApi(400, 'NOT-400', 'Variable desconocida');
    expect(await fachada.armarVistaPrevia(DATOS)).toBe(false);
    expect(fachada.vistaPrevia()).toBeNull();
    expect(fachada.errorAccion()).toBe('Variable desconocida (NOT-400)');
  });

  it('deberia validar antes de llamar a la API', async () => {
    const { fachada, plantillas } = crear();
    await fachada.abrirEditor('FACTURA');
    expect(await fachada.guardar({ ...DATOS, asunto: ' ' })).toBe(false);
    expect(fachada.errorAccion()).toContain(ERROR_ASUNTO_OBLIGATORIO);
    expect(plantillas.guardadas).toEqual([]);
  });

  it('deberia guardar, cerrar el editor y volver a leer la lista', async () => {
    const { fachada, plantillas } = crear();
    await fachada.cargar();
    await fachada.abrirEditor('NOTA_CREDITO');

    expect(await fachada.guardar({ ...DATOS, asunto: '  Con espacios  ' })).toBe(true);

    expect(plantillas.guardadas).toEqual([{ tipo: 'NOTA_CREDITO', datos: { ...DATOS, asunto: 'Con espacios' } }]);
    expect(fachada.aviso()).toBe(AVISO_GUARDADA);
    expect(fachada.edicion()).toBeNull();
    expect(fachada.plantillas.items().map((p) => p.tipoComprobante)).toEqual(['FACTURA', 'NOTA_CREDITO']);
  });

  it('deberia eliminar la plantilla y cerrar su editor', async () => {
    const { fachada, plantillas } = crear();
    await fachada.cargar();
    await fachada.abrirEditor('FACTURA');

    expect(await fachada.eliminar('FACTURA')).toBe(true);

    expect(plantillas.eliminadas).toEqual(['FACTURA']);
    expect(fachada.aviso()).toBe(AVISO_ELIMINADA);
    expect(fachada.edicion()).toBeNull();
    expect(fachada.plantillas.items()).toEqual([]);
  });

  it('deberia ver el historial y llevar una version al editor', async () => {
    const { fachada, plantillas } = crear();
    const anterior: VersionPlantilla = { ...DATOS, asunto: 'Versión 2', version: 2, accion: 'REEMPLAZADA', registradoEn: '2026-12-01T00:00:00Z' };
    plantillas.historial.set('FACTURA', [anterior]);

    fachada.usarVersion(anterior);
    expect(fachada.edicion()).toBeNull();

    await fachada.verHistorial('FACTURA');
    expect(fachada.historial.items()).toEqual([anterior]);

    fachada.usarVersion(anterior);
    expect(fachada.edicion()).toMatchObject({ tipo: 'FACTURA', datos: { asunto: 'Versión 2' } });
    expect(fachada.aviso()).toBe(AVISO_VERSION_CARGADA);

    fachada.cerrarHistorial();
    expect(fachada.tipoHistorial()).toBeNull();
  });

  it('deberia volver a leer el historial abierto al guardar el mismo tipo', async () => {
    const { fachada, plantillas } = crear();
    await fachada.verHistorial('FACTURA');
    expect(fachada.historial.items()).toEqual([]);

    plantillas.historial.set('FACTURA', [{ ...DATOS, version: 3, accion: 'REEMPLAZADA', registradoEn: '2026-12-08T00:00:00Z' }]);
    await fachada.abrirEditor('FACTURA');
    await fachada.guardar(DATOS);

    expect(fachada.historial.items()).toHaveLength(1);
  });
});
