import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { BusquedaClientes } from '../../aplicacion/interfaces/busqueda-clientes';
import type { BusquedaItems } from '../../aplicacion/interfaces/busqueda-items';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import type { ItemVendible } from '../../dominio/linea/interfaces/item-vendible';
import { obtenerConfiguracion } from '../configuracion/configuracion';

/** Las coincidencias que se muestran al buscar: la primera página, solo activos. */
const LIMITE_RESULTADOS = 10;

function armarParametrosBusqueda(texto: string, campoActivo: string) {
  return { q: texto, [campoActivo]: true, page: 0, limit: LIMITE_RESULTADOS };
}

// Buscar el ítem que se vende (inventario-service).
@Injectable()
export class BusquedaItemsHttp implements BusquedaItems {
  private readonly http = inject(HttpClient);

  async buscar(texto: string): Promise<readonly ItemVendible[]> {
    const { apiInventarioUrl } = await obtenerConfiguracion();
    const pagina = await firstValueFrom(
      this.http.get<Pagina<ItemVendible>>(`${apiInventarioUrl}/items`, { params: armarParametrosBusqueda(texto, 'activo') }),
    );
    return pagina.items;
  }
}

// Buscar un cliente guardado de la empresa (comprobantes-service).
@Injectable()
export class BusquedaClientesHttp implements BusquedaClientes {
  private readonly http = inject(HttpClient);

  async buscar(texto: string): Promise<readonly Cliente[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const pagina = await firstValueFrom(this.http.get<Pagina<Cliente>>(`${apiUrl}/clientes`, { params: armarParametrosBusqueda(texto, 'activo') }));
    return pagina.items;
  }
}
