import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { NOMBRE_TIPO_GENERICO, TIPO_PLANTILLA_GENERICO, normalizarPlantilla, validarPlantilla } from '../../dominio/plantilla/plantilla';
import type { DatosPlantilla } from '../../dominio/plantilla/interfaces/datos-plantilla';
import type { Plantilla } from '../../dominio/plantilla/interfaces/plantilla';
import type { TipoPlantilla } from '../../dominio/plantilla/tipos/tipo-plantilla';
import type { VariablePlantilla } from '../../dominio/plantilla/interfaces/variable-plantilla';
import type { VersionPlantilla } from '../../dominio/plantilla/interfaces/version-plantilla';
import type { VistaPrevia } from '../../dominio/plantilla/interfaces/vista-previa';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { CATALOGO_TIPOS_COMPROBANTE, ESCRITURA_PLANTILLAS, LECTURA_PLANTILLAS } from '../puertos';
import type { Edicion } from './interfaces/edicion';

const ORDEN_PLANTILLAS = 'tipoComprobante,asc';
const ORDEN_HISTORIAL = 'version,desc';

export const AVISO_GUARDADA = 'Plantilla guardada. Los próximos correos de este tipo salen con ella.';
export const AVISO_ELIMINADA = 'Plantilla eliminada. Los correos de este tipo vuelven a la plantilla por defecto.';
export const AVISO_POR_DEFECTO_CARGADA = 'Se cargó la plantilla por defecto en el editor. Guárdala para usarla.';
export const AVISO_VERSION_CARGADA = 'Se cargó la versión en el editor. Guárdala para volver a usarla.';

function extraerDatos(origen: DatosPlantilla): DatosPlantilla {
  return { asunto: origen.asunto, cuerpoHtml: origen.cuerpoHtml, cuerpoTexto: origen.cuerpoTexto ?? '', activa: origen.activa };
}

// Caso de uso "plantillas de correo": las propias de la empresa activa, el editor con vista previa y el historial.
@Injectable()
export class FachadaPlantillas extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_PLANTILLAS);
  private readonly escritura = inject(ESCRITURA_PLANTILLAS);
  private readonly catalogoTipos = inject(CATALOGO_TIPOS_COMPROBANTE);

  /** Los tipos con plantilla: los del catálogo de la base de datos más la genérica, que cubre a los demás. */
  readonly tiposPlantilla = new ListaCatalogo(async () => [
    ...(await this.catalogoTipos.listar()),
    { valor: TIPO_PLANTILLA_GENERICO, texto: NOMBRE_TIPO_GENERICO },
  ]);

  readonly errorCarga = signal<string | undefined>(undefined);
  readonly variables = signal<readonly VariablePlantilla[]>([]);
  readonly edicion = signal<Edicion | null>(null);
  readonly vistaPrevia = signal<VistaPrevia | null>(null);
  readonly tipoHistorial = signal<TipoPlantilla | null>(null);

  readonly plantillas = new FachadaListadoPaginado<Plantilla>((consulta) => this.lectura.listar(consulta), undefined, {
    orden: ORDEN_PLANTILLAS,
  });

  readonly historial = new FachadaListadoPaginado<VersionPlantilla>(
    (consulta) => {
      const tipo = this.tipoHistorial();
      return tipo ? this.lectura.listarHistorial(tipo, consulta) : Promise.resolve({ items: [], page: 0, limit: consulta.limit, total: 0, totalPages: 0 });
    },
    undefined,
    { orden: ORDEN_HISTORIAL },
  );

  async cargar(): Promise<void> {
    this.errorCarga.set(undefined);
    try {
      const [variables] = await Promise.all([this.lectura.listarVariables(), this.plantillas.cargar(0)]);
      this.variables.set(variables);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  /** Abre el editor con la plantilla propia del tipo o, si no hay, con la de por defecto como punto de partida. */
  async abrirEditor(tipo: TipoPlantilla): Promise<void> {
    this.limpiarMensajes();
    this.vistaPrevia.set(null);
    this.ocupado.set(true);
    try {
      const propia = await this.lectura.obtener(tipo);
      if (propia) {
        this.edicion.set({ tipo, nueva: false, version: propia.version, datos: extraerDatos(propia) });
      } else {
        const porDefecto = await this.lectura.obtenerPorDefecto(tipo);
        this.edicion.set({ tipo, nueva: true, version: null, datos: { ...extraerDatos(porDefecto), activa: true } });
      }
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    } finally {
      this.ocupado.set(false);
    }
  }

  /** Reemplaza el texto del editor por la plantilla por defecto del tipo (no guarda nada). */
  async cargarPorDefecto(): Promise<void> {
    const actual = this.edicion();
    if (!actual) {
      return;
    }
    await this.ejecutar(AVISO_POR_DEFECTO_CARGADA, async () => {
      const porDefecto = await this.lectura.obtenerPorDefecto(actual.tipo);
      this.edicion.set({ ...actual, datos: { ...extraerDatos(porDefecto), activa: actual.datos.activa } });
      this.vistaPrevia.set(null);
    });
  }

  /** Lleva al editor una versión del historial para volver a usarla (no guarda nada). */
  usarVersion(version: VersionPlantilla): void {
    const tipo = this.tipoHistorial();
    if (!tipo) {
      return;
    }
    const actual = this.edicion();
    const abierta = actual?.tipo === tipo ? actual : null;
    this.edicion.set({ tipo, nueva: abierta?.nueva ?? false, version: abierta?.version ?? null, datos: extraerDatos(version) });
    this.vistaPrevia.set(null);
    this.limpiarMensajes();
    this.aviso.set(AVISO_VERSION_CARGADA);
  }

  cerrarEditor(): void {
    this.edicion.set(null);
    this.vistaPrevia.set(null);
  }

  async armarVistaPrevia(datos: DatosPlantilla): Promise<boolean> {
    const actual = this.edicion();
    const errores = validarPlantilla(datos);
    if (!actual || errores.length > 0) {
      return this.fallar(errores);
    }
    this.limpiarMensajes();
    this.ocupado.set(true);
    try {
      this.vistaPrevia.set(await this.escritura.armarVistaPrevia(actual.tipo, normalizarPlantilla(datos)));
      return true;
    } catch (error) {
      this.vistaPrevia.set(null);
      this.errorAccion.set(obtenerMensajeDeError(error));
      return false;
    } finally {
      this.ocupado.set(false);
    }
  }

  async guardar(datos: DatosPlantilla): Promise<boolean> {
    const actual = this.edicion();
    const errores = validarPlantilla(datos);
    if (!actual || errores.length > 0) {
      return this.fallar(errores);
    }
    const guardado = await this.ejecutar(AVISO_GUARDADA, async () => {
      await this.escritura.guardar(actual.tipo, normalizarPlantilla(datos));
      await this.plantillas.cargar(this.plantillas.pagina()?.page);
      await this.recargarHistorialDe(actual.tipo);
    });
    if (guardado) {
      this.cerrarEditor();
    }
    return guardado;
  }

  async eliminar(tipo: TipoPlantilla): Promise<boolean> {
    return this.ejecutar(AVISO_ELIMINADA, async () => {
      await this.escritura.eliminar(tipo);
      if (this.edicion()?.tipo === tipo) {
        this.cerrarEditor();
      }
      await this.plantillas.cargar(0);
      await this.recargarHistorialDe(tipo);
    });
  }

  async verHistorial(tipo: TipoPlantilla): Promise<void> {
    this.tipoHistorial.set(tipo);
    await this.historial.cargar(0);
  }

  cerrarHistorial(): void {
    this.tipoHistorial.set(null);
  }

  private async recargarHistorialDe(tipo: TipoPlantilla): Promise<void> {
    if (this.tipoHistorial() === tipo) {
      await this.historial.cargar(0);
    }
  }
}
