import { Injectable, inject } from '@angular/core';
import { FachadaListadoPaginado } from '@facturacion-frontend/ui';
import { validarBodega } from '../../dominio/bodega/bodega';
import type { Bodega } from '../../dominio/bodega/interfaces/bodega';
import type { DatosBodega } from '../../dominio/bodega/interfaces/datos-bodega';
import type { FiltrosBodegas } from '../../dominio/bodega/interfaces/filtros-bodegas';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { ESCRITURA_BODEGAS, LECTURA_BODEGAS } from '../puertos';

const ORDEN = 'codigo,asc';

export const AVISO_BODEGA_CREADA = 'Bodega creada.';
export const AVISO_BODEGA_CAMBIADA = 'Bodega actualizada.';

// Caso de uso "bodegas": listado con filtros, alta y cambios (nombre, dirección, estado y cuál es la principal).
@Injectable()
export class FachadaBodegas extends EstadoAcciones {
  private readonly lectura = inject(LECTURA_BODEGAS);
  private readonly escritura = inject(ESCRITURA_BODEGAS);

  readonly bodegas = new FachadaListadoPaginado<Bodega, FiltrosBodegas>(
    (consulta, filtros) => this.lectura.listar(consulta, filtros),
    {},
    { orden: ORDEN },
  );

  /** Los errores del listado los guarda y los muestra la tabla (bodegas.error). */
  cargar(): Promise<void> {
    return this.bodegas.cargar(0);
  }

  filtrar(filtros: FiltrosBodegas): Promise<void> {
    return this.bodegas.aplicarFiltros(filtros);
  }

  async crear(datos: DatosBodega): Promise<boolean> {
    const errores = validarBodega(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_BODEGA_CREADA, async () => {
      await this.escritura.crear(datos);
      await this.bodegas.cargar(0);
    });
  }

  async actualizar(id: string, datos: DatosBodega): Promise<boolean> {
    const errores = validarBodega(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_BODEGA_CAMBIADA, async () => {
      await this.escritura.actualizar(id, datos);
      // Cambiar la principal altera también a otra bodega de la lista: se vuelve a leer la página.
      await this.bodegas.cargar(this.bodegas.pagina()?.page);
    });
  }
}
