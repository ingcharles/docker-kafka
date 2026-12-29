import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { ListaCatalogo } from '@facturacion-frontend/ui';
import { validarColor, validarEmpresa } from '../../dominio/empresa/empresa';
import type { DatosEmpresa } from '../../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { EmpresaActiva } from '../empresa-activa/empresa-activa';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_AMBIENTES, CATALOGO_COLORES_INTERFAZ, CATALOGO_ANCHOS_TICKET, CATALOGO_COLORES_RIDE, CATALOGO_REGIMENES_RIMPE, REPOSITORIO_EMPRESA } from '../puertos';

export const AVISO_EMPRESA_GUARDADA = 'Datos de la empresa guardados.';
export const ERROR_SIN_EMPRESA = 'No hay una empresa activa. Elige una en la barra superior.';

// Caso de uso "datos de la empresa": ver y cambiar lo que sale en los comprobantes, y los colores del RIDE y de la interfaz y el ancho del ticket.
@Injectable()
export class FachadaEmpresa extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_EMPRESA);
  private readonly activa = inject(EmpresaActiva);
  private readonly catalogoAmbientes = inject(CATALOGO_AMBIENTES);
  private readonly catalogoRegimenes = inject(CATALOGO_REGIMENES_RIMPE);
  private readonly catalogoColores = inject(CATALOGO_COLORES_INTERFAZ);
  private readonly catalogoColoresRide = inject(CATALOGO_COLORES_RIDE);
  private readonly catalogoAnchos = inject(CATALOGO_ANCHOS_TICKET);

  /** Los ambientes y los regímenes RIMPE salen del catálogo de la base de datos, no de una lista en el código. */
  readonly ambientes = new ListaCatalogo(() => this.catalogoAmbientes.listar());
  readonly regimenes = new ListaCatalogo(() => this.catalogoRegimenes.listar());
  readonly coloresInterfaz = new ListaCatalogo(() => this.catalogoColores.listar());
  readonly coloresRide = new ListaCatalogo(() => this.catalogoColoresRide.listar());
  readonly anchosTicket = new ListaCatalogo(() => this.catalogoAnchos.listar());

  readonly empresa = signal<Empresa | null>(null);
  readonly color = signal('');
  readonly colorInterfaz = signal('');
  readonly anchoTicket = signal('');
  readonly cargando = signal(false);
  readonly errorCarga = signal<string | undefined>(undefined);

  async cargar(): Promise<void> {
    void this.ambientes.cargar();
    void this.regimenes.cargar();
    void this.coloresInterfaz.cargar();
    void this.coloresRide.cargar();
    void this.anchosTicket.cargar();
    this.cargando.set(true);
    this.errorCarga.set(undefined);
    try {
      const empresa = await this.activa.renovar();
      this.empresa.set(empresa);
      const colores = empresa ? await this.repositorio.obtenerColores(empresa.id) : { ride: '', interfaz: '', anchoTicket: '' };
      this.color.set(colores.ride);
      this.colorInterfaz.set(colores.interfaz);
      this.anchoTicket.set(colores.anchoTicket);
      if (!empresa) {
        this.errorCarga.set(ERROR_SIN_EMPRESA);
      }
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  async guardar(datos: DatosEmpresa, color: string, colorInterfaz: string, anchoTicket = ''): Promise<boolean> {
    const actual = this.empresa();
    if (!actual) {
      return this.fallar([ERROR_SIN_EMPRESA]);
    }
    const errores = [...validarEmpresa(datos), ...validarColor(color)];
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    const guardado = await this.ejecutar(AVISO_EMPRESA_GUARDADA, async () => {
      await this.repositorio.actualizar(actual.id, datos);
      await this.repositorio.guardarColorRide(actual.id, color);
      await this.repositorio.guardarColorInterfaz(actual.id, colorInterfaz);
      await this.repositorio.guardarAnchoTicket(actual.id, anchoTicket);
      this.shell.avisarAparienciaCambiada();
    });
    if (guardado) {
      await this.cargar();
    }
    return guardado;
  }
}
