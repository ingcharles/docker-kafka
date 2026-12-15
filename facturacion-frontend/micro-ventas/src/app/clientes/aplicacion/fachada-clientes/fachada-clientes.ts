import { Injectable, inject, signal } from '@angular/core';
import { TIPO_CONSUMIDOR_FINAL, obtenerMensajeDeError, puede } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { validarCliente } from '../../dominio/cliente/cliente';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import type { DatosCliente } from '../../dominio/cliente/interfaces/datos-cliente';
import type { FiltrosClientes } from '../../dominio/cliente/interfaces/filtros-clientes';
import { CATALOGO_TIPOS_IDENTIFICACION, ESCRITURA_CLIENTES, LECTURA_CLIENTES, SHELL } from '../puertos';

const ORDEN = 'razonSocial,asc';
const PERMISO_ESCRITURA = 'clientes:write';

export const AVISO_CLIENTE_CREADO = 'Cliente creado.';
export const AVISO_CLIENTE_CAMBIADO = 'Cliente actualizado.';
export const AVISO_CLIENTE_ACTIVADO = 'Cliente activado.';
export const AVISO_CLIENTE_DESACTIVADO = 'Cliente desactivado: ya no aparece al emitir.';

// Caso de uso "clientes": listado con filtros, alta, cambios y activar o desactivar.
@Injectable()
export class FachadaClientes {
  private readonly lectura = inject(LECTURA_CLIENTES);
  private readonly escritura = inject(ESCRITURA_CLIENTES);
  private readonly shell = inject(SHELL);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_IDENTIFICACION);

  /** Los tipos de identificación salen del catálogo de la base de datos; consumidor final no se guarda como cliente, se elige al emitir. */
  readonly tiposIdentificacion = new ListaCatalogo(async () => (await this.catalogoTipos.listar()).filter((tipo) => tipo.valor !== TIPO_CONSUMIDOR_FINAL));

  readonly puedeEscribir = signal(false);
  readonly ocupado = signal(false);
  readonly aviso = signal<string | undefined>(undefined);
  readonly errorAccion = signal<string | undefined>(undefined);

  readonly clientes = new FachadaListadoPaginado<Cliente, FiltrosClientes>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN },
  );

  async cargarPermisos(): Promise<void> {
    const permisos = await this.shell.obtenerPermisos();
    this.puedeEscribir.set(permisos !== null && puede(permisos, PERMISO_ESCRITURA));
  }

  limpiarMensajes(): void {
    this.aviso.set(undefined);
    this.errorAccion.set(undefined);
  }

  mostrarMigas(etiqueta: string | null): void {
    this.shell.ponerMigas(etiqueta ? [{ label: etiqueta }] : []);
  }

  /** Los errores del listado los guarda y los muestra la tabla (clientes.error). */
  cargar(): Promise<void> {
    return this.clientes.cargar(0);
  }

  filtrar(filtros: FiltrosClientes): Promise<void> {
    return this.clientes.aplicarFiltros(filtros);
  }

  crear(datos: DatosCliente): Promise<boolean> {
    return this.guardar(datos, AVISO_CLIENTE_CREADO, async () => {
      await this.escritura.crear(datos);
      await this.clientes.cargar(0);
    });
  }

  actualizar(id: string, datos: DatosCliente): Promise<boolean> {
    return this.guardar(datos, AVISO_CLIENTE_CAMBIADO, async () => {
      await this.escritura.actualizar(id, datos);
      await this.recargarPaginaActual();
    });
  }

  cambiarEstado(cliente: Cliente, activo: boolean): Promise<boolean> {
    return this.ejecutar(activo ? AVISO_CLIENTE_ACTIVADO : AVISO_CLIENTE_DESACTIVADO, async () => {
      await this.escritura.cambiarEstado(cliente.id, activo);
      await this.recargarPaginaActual();
    });
  }

  private async guardar(datos: DatosCliente, avisoExito: string, accion: () => Promise<void>): Promise<boolean> {
    const errores = validarCliente(datos);
    if (errores.length > 0) {
      this.limpiarMensajes();
      this.errorAccion.set(errores.join(' '));
      return false;
    }
    return this.ejecutar(avisoExito, accion);
  }

  private recargarPaginaActual(): Promise<void> {
    return this.clientes.cargar(this.clientes.pagina()?.page);
  }

  private async ejecutar(avisoExito: string, accion: () => Promise<void>): Promise<boolean> {
    this.ocupado.set(true);
    this.limpiarMensajes();
    try {
      await accion();
      this.aviso.set(avisoExito);
      return true;
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }
}
