import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoUnidadesMedida } from '../../aplicacion/interfaces/catalogo-unidades-medida';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO = 'unidad_medida';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP del catálogo de unidades de medida (comprobantes-service): solo las activas, de 200 en 200.
@Injectable()
export class CatalogoUnidadesMedidaHttp implements CatalogoUnidadesMedida {
  private readonly http = inject(HttpClient);

  async listar(): Promise<readonly ElementoCatalogo[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiCatalogosUrl}/catalogos/${CATALOGO}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
