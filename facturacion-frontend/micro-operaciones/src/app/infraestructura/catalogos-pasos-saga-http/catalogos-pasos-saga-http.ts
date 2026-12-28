import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo, type FilaCatalogo, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogosPasosSaga } from '../../aplicacion/interfaces/catalogos-pasos-saga';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO_PASOS = 'paso_saga';
const CATALOGO_ESTADOS_PASO = 'estado_paso_saga';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

// Adaptador HTTP de los catálogos de pasos de una saga (comprobantes-service): solo los activos, de 200 en 200.
@Injectable()
export class CatalogosPasosSagaHttp implements CatalogosPasosSaga {
  private readonly http = inject(HttpClient);

  listarPasos(): Promise<readonly ElementoCatalogo[]> {
    return this.listar(CATALOGO_PASOS);
  }

  listarEstadosPaso(): Promise<readonly ElementoCatalogo[]> {
    return this.listar(CATALOGO_ESTADOS_PASO);
  }

  private async listar(catalogo: string): Promise<readonly ElementoCatalogo[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaCatalogo>>(`${apiCatalogosUrl}/catalogos/${catalogo}`, { params: Object.fromEntries(armarParametros(consulta, { activo: true })) })),
    );
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
