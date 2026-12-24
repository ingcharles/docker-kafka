import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoEstadosComprobante } from '../../aplicacion/interfaces/catalogo-estados-comprobante';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO = 'estado_comprobante';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP del catálogo de estados de un comprobante (comprobantes-service): solo los activos.
@Injectable()
export class CatalogoEstadosComprobanteHttp implements CatalogoEstadosComprobante {
  private readonly http = inject(HttpClient);

  async listar(): Promise<readonly ElementoCatalogo[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiUrl}/catalogos/${CATALOGO}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
