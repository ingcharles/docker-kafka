import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraBodegas } from '../../aplicacion/interfaces/escritura-bodegas';
import type { LecturaBodegas } from '../../aplicacion/interfaces/lectura-bodegas';
import type { Bodega } from '../../dominio/bodega/interfaces/bodega';
import type { DatosBodega } from '../../dominio/bodega/interfaces/datos-bodega';
import type { ExistenciaBodega } from '../../dominio/bodega/interfaces/existencia-bodega';
import type { FiltrosBodegas } from '../../dominio/bodega/interfaces/filtros-bodegas';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'bodegas';
const RECURSO_ITEMS = 'items';
const SUBRECURSO_EXISTENCIAS = 'existencias';

function limpiarDireccion(direccion: string): string | null {
  const limpia = direccion.trim();
  return limpia === '' ? null : limpia;
}

// Adaptador HTTP de las bodegas y de las existencias de un ítem por bodega (inventario-service).
@Injectable()
export class RepositorioBodegasHttp implements LecturaBodegas, EscrituraBodegas {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltrosBodegas): Promise<Pagina<Bodega>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Bodega>>(await this.base(), { params }));
  }

  async listarExistencias(itemId: string): Promise<readonly ExistenciaBodega[]> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(
      this.http.get<ExistenciaBodega[]>(`${apiUrl}/${RECURSO_ITEMS}/${encodeURIComponent(itemId)}/${SUBRECURSO_EXISTENCIAS}`),
    );
  }

  async crear(datos: DatosBodega): Promise<void> {
    const cuerpo = { codigo: datos.codigo.trim(), nombre: datos.nombre.trim(), direccion: limpiarDireccion(datos.direccion) };
    await firstValueFrom(this.http.post<unknown>(await this.base(), cuerpo));
  }

  async actualizar(id: string, datos: DatosBodega): Promise<void> {
    const cuerpo = {
      nombre: datos.nombre.trim(),
      direccion: limpiarDireccion(datos.direccion),
      activa: datos.activa,
      esPrincipal: datos.esPrincipal,
    };
    await firstValueFrom(this.http.put<unknown>(`${await this.base()}/${encodeURIComponent(id)}`, cuerpo));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/${RECURSO}`;
  }
}
