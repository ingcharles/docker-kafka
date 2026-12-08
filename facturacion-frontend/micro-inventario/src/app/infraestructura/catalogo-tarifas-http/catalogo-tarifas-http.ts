import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, recorrerPaginas, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { CatalogoTarifas } from '../../aplicacion/puertos';
import type { TarifaImpuesto } from '../../dominio/tarifa/tarifa';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const CATALOGO = 'tarifa_impuesto';

/** Fila del catálogo tal como la devuelve la API: columnas con el nombre de la tabla. */
interface FilaTarifa {
  readonly impuesto_codigo: string;
  readonly codigo_porcentaje: string;
  readonly descripcion: string;
  readonly tarifa: number;
}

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
    }));
  }
}
