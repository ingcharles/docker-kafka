import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraCategorias } from '../../aplicacion/interfaces/escritura-categorias';
import type { LecturaCategorias } from '../../aplicacion/interfaces/lectura-categorias';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import type { DatosCategoria } from '../../dominio/categoria/interfaces/datos-categoria';
import type { FiltrosCategorias } from '../../dominio/categoria/interfaces/filtros-categorias';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'categorias';

function armarCuerpo(datos: DatosCategoria) {
  const descripcion = datos.descripcion.trim();
  return {
    nombre: datos.nombre.trim(),
    categoriaPadreId: datos.categoriaPadreId === '' ? null : datos.categoriaPadreId,
    descripcion: descripcion === '' ? null : descripcion,
  };
}

// Adaptador HTTP de las categorías (inventario-service).
@Injectable()
export class RepositorioCategoriasHttp implements LecturaCategorias, EscrituraCategorias {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltrosCategorias): Promise<Pagina<Categoria>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Categoria>>(await this.base(), { params }));
  }

  async crear(datos: DatosCategoria): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(await this.base(), armarCuerpo(datos)));
  }

  async actualizar(id: string, datos: DatosCategoria): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(`${await this.base()}/${encodeURIComponent(id)}`, { ...armarCuerpo(datos), activa: datos.activa }));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/${RECURSO}`;
  }
}
