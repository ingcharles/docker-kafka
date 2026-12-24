import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoEfectosPermiso } from '../../aplicacion/interfaces/catalogo-efectos-permiso';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO = 'efecto_permiso';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP del catálogo de efectos de permiso (comprobantes-service): solo los activos.
@Injectable()
export class CatalogoEfectosPermisoHttp implements CatalogoEfectosPermiso {
  private readonly http = inject(HttpClient);

  async listar(): Promise<readonly ElementoCatalogo[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiCatalogosUrl}/catalogos/${CATALOGO}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
