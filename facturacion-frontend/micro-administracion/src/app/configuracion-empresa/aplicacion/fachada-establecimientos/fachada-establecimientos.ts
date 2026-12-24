import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { validarEstablecimiento, validarPuntoEmision } from '../../dominio/establecimiento/establecimiento';
import type { DatosEstablecimiento } from '../../dominio/establecimiento/interfaces/datos-establecimiento';
import type { DatosPuntoEmision } from '../../dominio/establecimiento/interfaces/datos-punto-emision';
import type { Establecimiento } from '../../dominio/establecimiento/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/establecimiento/interfaces/punto-emision';
import { EmpresaActiva } from '../empresa-activa/empresa-activa';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_TIPOS_ESTABLECIMIENTO, REPOSITORIO_ESTABLECIMIENTOS } from '../puertos';

const ORDEN = 'codigo,asc';

export const AVISO_ESTABLECIMIENTO_CREADO = 'Establecimiento creado.';
export const AVISO_ESTABLECIMIENTO_CAMBIADO = 'Establecimiento actualizado.';
export const AVISO_PUNTO_CREADO = 'Punto de emisión creado.';
export const AVISO_PUNTO_CAMBIADO = 'Punto de emisión actualizado.';
export const ERROR_SIN_EMPRESA = 'No hay una empresa activa. Elige una en la barra superior.';

// Caso de uso "establecimientos": los de la empresa activa y, al elegir uno, sus puntos de emisión.
@Injectable()
export class FachadaEstablecimientos extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_ESTABLECIMIENTOS);
  private readonly activa = inject(EmpresaActiva);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_ESTABLECIMIENTO);
  private empresaId = '';

  readonly tipos = new ListaCatalogo(() => this.catalogoTipos.listar());

  readonly establecimientoElegido = signal<Establecimiento | null>(null);
  readonly errorCarga = signal<string | undefined>(undefined);

  readonly establecimientos = new FachadaListadoPaginado<Establecimiento>(
    (consulta) => this.repositorio.listar(this.empresaId, consulta),
    undefined,
    { orden: ORDEN },
  );

  readonly puntos = new FachadaListadoPaginado<PuntoEmision>(
    (consulta) => this.repositorio.listarPuntos(this.empresaId, this.establecimientoElegido()?.id ?? '', consulta),
    undefined,
    { orden: ORDEN },
  );

  async cargar(): Promise<void> {
    void this.tipos.cargar();
    this.errorCarga.set(undefined);
    try {
      const empresa = await this.activa.obtener();
      if (!empresa) {
        this.errorCarga.set(ERROR_SIN_EMPRESA);
        return;
      }
      this.empresaId = empresa.id;
      this.cerrarEstablecimiento();
      await this.establecimientos.cargar(0);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  async elegirEstablecimiento(establecimiento: Establecimiento): Promise<void> {
    this.limpiarMensajes();
    this.establecimientoElegido.set(establecimiento);
    await this.puntos.cargar(0);
  }

  cerrarEstablecimiento(): void {
    this.establecimientoElegido.set(null);
  }

  async crearEstablecimiento(datos: DatosEstablecimiento): Promise<boolean> {
    const errores = validarEstablecimiento(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_ESTABLECIMIENTO_CREADO, async () => {
      await this.repositorio.crear(this.empresaId, datos);
      await this.establecimientos.cargar(0);
    });
  }

  async cambiarEstablecimiento(id: string, datos: DatosEstablecimiento): Promise<boolean> {
    const errores = validarEstablecimiento(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_ESTABLECIMIENTO_CAMBIADO, async () => {
      await this.repositorio.actualizar(this.empresaId, id, { direccion: datos.direccion, tipo: datos.tipo, activo: datos.activo });
      await this.establecimientos.cargar(this.establecimientos.pagina()?.page);
    });
  }

  async crearPunto(datos: DatosPuntoEmision): Promise<boolean> {
    const establecimiento = this.establecimientoElegido();
    const errores = validarPuntoEmision(datos);
    if (!establecimiento || errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_PUNTO_CREADO, async () => {
      await this.repositorio.crearPunto(this.empresaId, establecimiento.id, datos);
      await this.puntos.cargar(0);
    });
  }

  async cambiarPunto(id: string, datos: DatosPuntoEmision): Promise<boolean> {
    const establecimiento = this.establecimientoElegido();
    if (!establecimiento) {
      return this.fallar([ERROR_SIN_EMPRESA]);
    }
    return this.ejecutar(AVISO_PUNTO_CAMBIADO, async () => {
      await this.repositorio.actualizarPunto(this.empresaId, establecimiento.id, id, { descripcion: datos.descripcion, activo: datos.activo });
      await this.puntos.cargar(this.puntos.pagina()?.page);
    });
  }
}
