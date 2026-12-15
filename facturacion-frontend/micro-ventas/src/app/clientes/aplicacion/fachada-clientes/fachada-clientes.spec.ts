import { TestBed } from '@angular/core/testing';
import { ErrorApi, TIPO_CEDULA, TIPO_CONSUMIDOR_FINAL, TIPO_RUC } from '@facturacion-frontend/comun';
import { ERROR_RAZON_SOCIAL } from '../../dominio/cliente/cliente';
import type { DatosCliente } from '../../dominio/cliente/interfaces/datos-cliente';
import { CODIGO_CLIENTE_DUPLICADO, CatalogoTiposIdentificacionEnMemoria, ClientesEnMemoria, ShellEnMemoria, crearCliente } from '../dobles-en-memoria';
import { CATALOGO_TIPOS_IDENTIFICACION, ESCRITURA_CLIENTES, LECTURA_CLIENTES, SHELL } from '../puertos';
import {
  AVISO_CLIENTE_ACTIVADO, AVISO_CLIENTE_CAMBIADO, AVISO_CLIENTE_CREADO, AVISO_CLIENTE_DESACTIVADO, FachadaClientes,
} from './fachada-clientes';

const DATOS: DatosCliente = {
  tipoIdentificacion: TIPO_CEDULA, identificacion: '1710034065', razonSocial: 'Ana Pérez', correo: '', direccion: '', telefono: '',
};

function crear(permisos: readonly string[] | null = ['clientes:*'], clientes = new ClientesEnMemoria()) {
  const shell = new ShellEnMemoria(permisos);
  TestBed.configureTestingModule({
    providers: [
      FachadaClientes,
      { provide: LECTURA_CLIENTES, useValue: clientes },
      { provide: ESCRITURA_CLIENTES, useValue: clientes },
      { provide: SHELL, useValue: shell },
      {
        provide: CATALOGO_TIPOS_IDENTIFICACION,
        useValue: new CatalogoTiposIdentificacionEnMemoria([
          { valor: TIPO_RUC, texto: 'RUC' },
          { valor: TIPO_CEDULA, texto: 'Cédula' },
          { valor: TIPO_CONSUMIDOR_FINAL, texto: 'Venta a consumidor final' },
        ]),
      },
    ],
  });
  return { fachada: TestBed.inject(FachadaClientes), clientes, shell };
}

describe('FachadaClientes', () => {
  it('deberia ofrecer los tipos de identificacion de la base sin consumidor final', async () => {
    const { fachada } = crear();
    await fachada.tiposIdentificacion.cargar();
    expect(fachada.tiposIdentificacion.opciones().map((opcion) => opcion.valor)).toEqual([TIPO_RUC, TIPO_CEDULA]);
    expect(fachada.tiposIdentificacion.obtenerTexto(TIPO_CEDULA)).toBe('Cédula');
  });

  it('deberia crear, editar, desactivar y activar un cliente', async () => {
    const { fachada, clientes } = crear();
    await fachada.cargar();
    expect(fachada.clientes.items()).toEqual([]);

    expect(await fachada.crear(DATOS)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CLIENTE_CREADO);
    const creado = fachada.clientes.items()[0];
    expect(creado.razonSocial).toBe('Ana Pérez');

    expect(await fachada.actualizar(creado.id, { ...DATOS, correo: 'ana@correo.ec' })).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CLIENTE_CAMBIADO);
    expect(fachada.clientes.items()[0].correo).toBe('ana@correo.ec');

    expect(await fachada.cambiarEstado(creado, false)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CLIENTE_DESACTIVADO);
    expect(await fachada.cambiarEstado(creado, true)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_CLIENTE_ACTIVADO);
    expect(clientes.estados).toEqual([{ id: creado.id, activo: false }, { id: creado.id, activo: true }]);
  });

  it('deberia validar antes de llamar a la API', async () => {
    const { fachada, clientes } = crear();
    expect(await fachada.crear({ ...DATOS, razonSocial: '' })).toBe(false);
    expect(await fachada.actualizar('x', { ...DATOS, razonSocial: '' })).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_RAZON_SOCIAL);
    expect(clientes.creados).toEqual([]);
  });

  it('deberia mostrar el error de la API con su codigo', async () => {
    const { fachada } = crear(['clientes:*'], new ClientesEnMemoria([crearCliente('1', { identificacion: DATOS.identificacion })]));
    expect(await fachada.crear(DATOS)).toBe(false);
    expect(fachada.errorAccion()).toContain(CODIGO_CLIENTE_DUPLICADO);
    expect(fachada.ocupado()).toBe(false);
  });

  it('deberia filtrar y guardar el error del listado', async () => {
    const clientes = new ClientesEnMemoria([crearCliente('1'), crearCliente('2', { activo: false, razonSocial: 'Bodega' })]);
    const { fachada } = crear(['clientes:read'], clientes);
    await fachada.filtrar({ activo: false, q: 'bod' });
    expect(fachada.clientes.items().map((c) => c.id)).toEqual(['2']);

    clientes.listar = () => Promise.reject(new ErrorApi(500, 'COMP-500', 'Falla'));
    await fachada.cargar();
    expect(fachada.clientes.error()).toBe('Falla (COMP-500)');
  });

  it('deberia dar permiso de escritura solo con clientes:write', async () => {
    const conEscritura = crear(['clientes:write']);
    await conEscritura.fachada.cargarPermisos();
    expect(conEscritura.fachada.puedeEscribir()).toBe(true);
    TestBed.resetTestingModule();

    const soloLectura = crear(['clientes:read']);
    await soloLectura.fachada.cargarPermisos();
    expect(soloLectura.fachada.puedeEscribir()).toBe(false);
    TestBed.resetTestingModule();

    const sinShell = crear(null);
    await sinShell.fachada.cargarPermisos();
    expect(sinShell.fachada.puedeEscribir()).toBe(false);
  });

  it('deberia poner y quitar las migas y limpiar los mensajes', async () => {
    const { fachada, shell } = crear();
    fachada.mostrarMigas('Editar cliente');
    fachada.mostrarMigas(null);
    expect(shell.migas).toEqual([[{ label: 'Editar cliente' }], []]);
    await fachada.crear({ ...DATOS, razonSocial: '' });
    fachada.limpiarMensajes();
    expect(fachada.errorAccion()).toBeUndefined();
  });
});
