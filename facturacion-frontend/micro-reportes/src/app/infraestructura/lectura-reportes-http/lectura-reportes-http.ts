import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { FilaReporte, LecturaReportes } from '../../aplicacion/puertos';
import { armarParametrosApi, type DefinicionReporte, type FiltrosReporte } from '../../dominio/reporte/reporte';
import { obtenerConfiguracion, type ConfiguracionMicro } from '../configuracion/configuracion';

/** La valoración del inventario trae su página dentro de `items`, junto al valor total. */
interface RespuestaConLista {
  readonly items: Pagina<FilaReporte>;
}

function elegirUrl(configuracion: ConfiguracionMicro, definicion: DefinicionReporte): string {
  return definicion.servicio === 'inventario' ? configuracion.apiInventarioUrl : configuracion.apiUrl;
}

// Adaptador HTTP del puerto LecturaReportes. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class LecturaReportesHttp implements LecturaReportes {
  private readonly http = inject(HttpClient);

  async listar(definicion: DefinicionReporte, filtros: FiltrosReporte, consulta: ConsultaPagina): Promise<Pagina<FilaReporte>> {
    const url = `${elegirUrl(await obtenerConfiguracion(), definicion)}${definicion.ruta}`;
    const params = { ...armarParametrosApi(definicion, filtros), ...Object.fromEntries(armarParametros(consulta)) };
    if (definicion.listaEn === 'items') {
      const respuesta = await firstValueFrom(this.http.get<RespuestaConLista>(url, { params }));
      return respuesta.items;
    }
    return firstValueFrom(this.http.get<Pagina<FilaReporte>>(url, { params }));
  }
}
