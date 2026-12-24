import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoAgrupaciones } from '../../aplicacion/interfaces/catalogo-agrupaciones';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO = 'agrupacion_reporte';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP del catálogo de agrupaciones de un reporte (comprobantes-service): solo los activos.
@Injectable()
export class CatalogoAgrupacionesHttp implements CatalogoAgrupaciones {
  private readonly http = inject(HttpClient);

  async listar(): Promise<readonly ElementoCatalogo[]> {
    const { apiUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiUrl}/catalogos/${CATALOGO}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
