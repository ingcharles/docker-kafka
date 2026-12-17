import { Injectable, computed, inject, signal } from '@angular/core';
import { obtenerMensajeDeError, recorrerPaginas } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import { validarCategoria } from '../../dominio/categoria/categoria';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import type { DatosCategoria } from '../../dominio/categoria/interfaces/datos-categoria';
import type { FiltrosCategorias } from '../../dominio/categoria/interfaces/filtros-categorias';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ESCRITURA_CATEGORIAS, LECTURA_CATEGORIAS } from '../puertos';

const ORDEN = 'nombre,asc';

export const AVISO_CATEGORIA_CREADA = 'Categoría creada.';
export const AVISO_CATEGORIA_CAMBIADA = 'Categoría actualizada.';

// Caso de uso "categorías": listado con filtros, alta y cambios.
@Injectable()
export class FachadaCategorias extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_CATEGORIAS);
  private readonly escritura = inject(ESCRITURA_CATEGORIAS);

  readonly categorias = new FachadaListadoPaginado<Categoria, FiltrosCategorias>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN },
  );

  /** Todas las categorías de la empresa (no solo la página): dan el nombre del padre y las opciones del formulario. */
  readonly todas = signal<readonly Categoria[]>([]);
  readonly porId = computed(() => new Map(this.todas().map((categoria) => [categoria.id, categoria])));

  /** Los errores del listado los guarda y los muestra la tabla (categorias.error). */
  async cargar(): Promise<void> {
    await Promise.all([this.categorias.cargar(0), this.cargarTodas()]);
  }

  filtrar(filtros: FiltrosCategorias): Promise<void> {
    return this.categorias.aplicarFiltros(filtros);
  }

  async crear(datos: DatosCategoria): Promise<boolean> {
    const errores = validarCategoria(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_CATEGORIA_CREADA, async () => {
      await this.escritura.crear(datos);
      await Promise.all([this.categorias.cargar(0), this.cargarTodas()]);
    });
  }

  async actualizar(id: string, datos: DatosCategoria): Promise<boolean> {
    const errores = validarCategoria(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_CATEGORIA_CAMBIADA, async () => {
      await this.escritura.actualizar(id, datos);
      await Promise.all([this.categorias.cargar(this.categorias.pagina()?.page), this.cargarTodas()]);
    });
  }

  private async cargarTodas(): Promise<void> {
    try {
      this.todas.set(await recorrerPaginas((consulta) => this.lectura.listar(consulta, {})));
    } catch (error) {
      this.fallar([obtenerMensajeDeError(error)]);
    }
  }
}
