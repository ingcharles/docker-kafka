import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { copiarPredeterminado, armarParametros, recorrerPaginas, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoTarifas } from '../../aplicacion/interfaces/catalogo-tarifas';
import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { FilaTarifa } from './interfaces/fila-tarifa';

const CATALOGO = 'tarifa_impuesto';

// Adaptador HTTP del catálogo de tarifas (comprobantes-service). Solo las vigentes hoy; la API pagina de 200 en 200.
@Injectable()
export class CatalogoTarifasHttp implements CatalogoTarifas {
  private readonly http = inject(HttpClient);

  async listarVigentes(): Promise<readonly TarifaImpuesto[]> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const ruta = `${apiCatalogosUrl}/catalogos/${CATALOGO}`;
    const filas = await recorrerPaginas((consulta) =>
      firstValueFrom(this.http.get<Pagina<FilaTarifa>>(ruta, { params: Object.fromEntries(armarParametros(consulta, { vigentes: true })) })),
    );
    return filas.map((fila) => ({
      impuestoCodigo: fila.impuesto_codigo,
      codigoPorcentaje: fila.codigo_porcentaje,
      descripcion: fila.descripcion,
      tarifa: Number(fila.tarifa),
      ...copiarPredeterminado(fila),
    }));
  }
}
