import { HttpClient } from '@angular/common/http';
import { inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Base de los adaptadores HTTP de los catálogos de comprobantes-service (por su propia URL: la empresa vive en firma-electronica-service):
// solo los activos, de 200 en 200. Cada catálogo indica su nombre.
export abstract class CatalogoSriHttp {
  private readonly http = inject(HttpClient);

  protected abstract readonly catalogo: string;
  /** La columna que viaja como valor; por defecto el código. */
  protected readonly columnaValor: string = COLUMNA_VALOR;

  async listar(): Promise<readonly ElementoCatalogo[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiCatalogosUrl}/catalogos/${this.catalogo}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, this.columnaValor, COLUMNA_TEXTO);
  }
}
