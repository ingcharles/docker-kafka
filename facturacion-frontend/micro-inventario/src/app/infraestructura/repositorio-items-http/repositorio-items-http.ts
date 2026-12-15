import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { EscrituraItems } from '../../aplicacion/interfaces/escritura-items';
import type { LecturaItems } from '../../aplicacion/interfaces/lectura-items';
import type { CambiosItem } from '../../dominio/item/interfaces/cambios-item';
import type { DatosItem } from '../../dominio/item/interfaces/datos-item';
import type { FiltrosItems } from '../../dominio/item/interfaces/filtros-items';
import type { Item } from '../../dominio/item/interfaces/item';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'items';

/** Texto vacío → null: la API distingue "sin valor" de un código. */
function vacioANulo(texto: string): string | null {
  const limpio = texto.trim();
  return limpio === '' ? null : limpio;
}

/** Campos comunes de alta y cambio. El estado va solo al actualizar: al crear, la API no lo recibe (empieza activo). */
function armarCambios(cambios: CambiosItem) {
  return {
    categoriaId: cambios.categoriaId,
    descripcion: cambios.descripcion.trim(),
    precioUnitario: cambios.precioUnitario,
    unidadMedida: vacioANulo(cambios.unidadMedida),
    stockMinimo: cambios.stockMinimo ?? 0,
    codigoPorcentajeIva: cambios.codigoPorcentajeIva,
    codigoIce: vacioANulo(cambios.codigoIce),
    codigoIrbpnr: vacioANulo(cambios.codigoIrbpnr),
  };
}

// Adaptador HTTP de los ítems (inventario-service). Token, trazas y errores los ponen los interceptores.
@Injectable()
export class RepositorioItemsHttp implements LecturaItems, EscrituraItems {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltrosItems): Promise<Pagina<Item>> {
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Item>>(await this.base(), { params }));
  }

  async crear(ruc: string, datos: DatosItem): Promise<void> {
    const cuerpo = {
      ...armarCambios(datos),
      ruc,
      tipo: datos.tipo,
      codigoPrincipal: datos.codigoPrincipal.trim(),
      codigoAuxiliar: vacioANulo(datos.codigoAuxiliar),
      bodegaId: vacioANulo(datos.bodegaId),
      cantidadInicial: datos.cantidadInicial ?? 0,
      costoInicial: datos.costoInicial,
    };
    await firstValueFrom(this.http.post<unknown>(await this.base(), cuerpo));
  }

  async actualizar(id: string, cambios: CambiosItem): Promise<void> {
    await firstValueFrom(this.http.put<unknown>(`${await this.base()}/${encodeURIComponent(id)}`, { ...armarCambios(cambios), activo: cambios.activo }));
  }

  private async base(): Promise<string> {
    const { apiUrl } = await obtenerConfiguracion();
    return `${apiUrl}/${RECURSO}`;
  }
}
