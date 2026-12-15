import { Injectable, inject } from '@angular/core';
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

  /** Los errores del listado los guarda y los muestra la tabla (categorias.error). */
  cargar(): Promise<void> {
    return this.categorias.cargar(0);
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
      await this.categorias.cargar(0);
    });
  }

  async actualizar(id: string, datos: DatosCategoria): Promise<boolean> {
    const errores = validarCategoria(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_CATEGORIA_CAMBIADA, async () => {
      await this.escritura.actualizar(id, datos);
      await this.categorias.cargar(this.categorias.pagina()?.page);
    });
  }
}
