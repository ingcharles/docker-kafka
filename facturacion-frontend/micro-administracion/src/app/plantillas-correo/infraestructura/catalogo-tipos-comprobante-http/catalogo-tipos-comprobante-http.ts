import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoTiposComprobante } from '../../aplicacion/interfaces/catalogo-tipos-comprobante';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO = 'tipo_comprobante';
const COLUMNA_VALOR = 'clave';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP del catálogo de tipos de comprobante (comprobantes-service, por su propia URL: las plantillas viven en notificacion-service): solo los activos, de 200 en 200.
@Injectable()
export class CatalogoTiposComprobanteHttp implements CatalogoTiposComprobante {
  private readonly http = inject(HttpClient);

  async listar(): Promise<readonly ElementoCatalogo[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiCatalogosUrl}/catalogos/${CATALOGO}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
