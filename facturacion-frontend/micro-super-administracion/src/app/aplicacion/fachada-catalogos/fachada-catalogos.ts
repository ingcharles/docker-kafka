import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError, recorrerPaginas } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import { COLUMNA_ACTIVO, armarCuerpo, armarOpcionesReferencia, buscarFaltantes, buscarListaFija, describirNombre, extraerClaves } from '../../dominio/catalogos/catalogos';
import type { ColumnaCatalogo } from '../../dominio/catalogos/interfaces/columna-catalogo';
import type { FilaCatalogo } from '../../dominio/catalogos/tipos/fila-catalogo';
import type { OpcionReferencia } from '../../dominio/catalogos/interfaces/opcion-referencia';
import type { FiltroFilasCatalogo } from '../../dominio/catalogos/interfaces/filtro-filas-catalogo';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_CATALOGOS_SRI } from '../puertos';

export const AVISO_FILA_REGISTRADA = 'La fila quedó registrada. Rige desde la siguiente emisión.';
export const AVISO_FILA_ACTUALIZADA = 'La fila quedó actualizada. Rige desde la siguiente emisión.';
export const AVISO_FILA_DADA_DE_BAJA = 'La fila quedó dada de baja: ya no se acepta al emitir.';
export const AVISO_FILA_REACTIVADA = 'La fila quedó reactivada.';

// Caso de uso "catálogos del SRI": elegir uno, ver sus filas y registrar, cambiar o dar de baja una fila. Las columnas las
// describe la API, así que la pantalla no conoce de antemano los campos de cada catálogo.
@Injectable()
export class FachadaCatalogos extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_CATALOGOS_SRI);

  readonly catalogos = signal<readonly string[]>([]);
  readonly catalogoElegido = signal<string | null>(null);
  readonly columnas = signal<readonly ColumnaCatalogo[]>([]);
  readonly errorCarga = signal<string | undefined>(undefined);
  /** Por nombre de columna, los valores que ofrecen las que apuntan a otro catálogo o tienen lista fija. */
  readonly opciones = signal<Readonly<Record<string, readonly OpcionReferencia[]>>>({});

  readonly filas = new FachadaListadoPaginado<FilaCatalogo, FiltroFilasCatalogo>(
    (consulta, filtros) => this.repositorio.listarFilas(this.catalogoElegido() ?? '', consulta, filtros),
    {},
  );

  async cargarCatalogos(): Promise<void> {
    this.errorCarga.set(undefined);
    try {
      this.catalogos.set(await this.repositorio.listarCatalogos());
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  async elegir(catalogo: string): Promise<void> {
    this.limpiarMensajes();
    this.errorCarga.set(undefined);
    this.catalogoElegido.set(catalogo);
    this.columnas.set([]);
    this.opciones.set({});
    // Las filas son del catálogo anterior: no se muestran con las columnas del nuevo.
    this.filas.pagina.set(null);
    if (catalogo === '') {
      this.catalogoElegido.set(null);
      return;
    }
    // Las filas se piden a la vez que las columnas: la tabla aparece antes.
    const filas = this.filas.aplicarFiltros({});
    try {
      const columnas = await this.repositorio.listarColumnas(catalogo);
      // Si entretanto se abrió otro catálogo, estas ya no sirven.
      if (catalogo !== this.catalogoElegido()) {
        return;
      }
      this.columnas.set(columnas);
      // La tabla no espera a las listas de otros catálogos: solo completan los nombres.
      await Promise.all([filas, this.cargarOpciones(catalogo, columnas)]);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  private async cargarOpciones(catalogo: string, columnas: readonly ColumnaCatalogo[]): Promise<void> {
    for (const { nombre, referencia } of columnas) {
      const fija = buscarListaFija(catalogo, nombre);
      if (fija) {
        this.opciones.update((actuales) => ({ ...actuales, [nombre]: fija }));
      }
      if (!referencia) {
        continue;
      }
      const filas = await recorrerPaginas((consulta) => this.repositorio.listarFilas(referencia.catalogo, consulta, { vigentes: true }));
      // Si entretanto se abrió otro catálogo, estas opciones ya no sirven.
      if (catalogo === this.catalogoElegido()) {
        this.opciones.update((actuales) => ({ ...actuales, [nombre]: armarOpcionesReferencia(referencia, filas) }));
      }
    }
  }

  /** Registra (`fila` nueva) o cambia (`editando`) una fila con los valores del formulario. */
  async guardar(valores: Readonly<Record<string, string>>, editando: boolean): Promise<boolean> {
    const catalogo = this.catalogoElegido();
    if (catalogo === null) {
      return false;
    }
    const faltantes = buscarFaltantes(this.columnas(), valores);
    if (faltantes.length > 0) {
      return this.fallar([`Completa: ${faltantes.map((nombre) => describirNombre(nombre).toLowerCase()).join(', ')}.`]);
    }
    const cuerpo = armarCuerpo(this.columnas(), valores);
    return this.ejecutar(editando ? AVISO_FILA_ACTUALIZADA : AVISO_FILA_REGISTRADA, async () => {
      await (editando ? this.repositorio.actualizar(catalogo, cuerpo) : this.repositorio.registrar(catalogo, cuerpo));
      await this.filas.cargar(this.filas.pagina()?.page);
    });
  }

  /** Da de baja una fila activa o reactiva una dada de baja. */
  cambiarEstado(fila: FilaCatalogo): Promise<boolean> {
    const catalogo = this.catalogoElegido();
    if (catalogo === null) {
      return Promise.resolve(false);
    }
    const activar = fila[COLUMNA_ACTIVO] !== true;
    return this.ejecutar(activar ? AVISO_FILA_REACTIVADA : AVISO_FILA_DADA_DE_BAJA, async () => {
      await this.repositorio.cambiarEstado(catalogo, extraerClaves(this.columnas(), fila), activar);
      await this.filas.cargar(this.filas.pagina()?.page);
    });
  }
}
