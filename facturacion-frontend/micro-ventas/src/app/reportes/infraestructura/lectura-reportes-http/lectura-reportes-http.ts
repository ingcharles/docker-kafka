import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { FilaReporte } from '../../aplicacion/tipos/fila-reporte';
import type { LecturaReportes } from '../../aplicacion/interfaces/lectura-reportes';
import { armarParametrosApi } from '../../dominio/reporte/reporte';
import type { DefinicionReporte } from '../../dominio/reporte/interfaces/definicion-reporte';
import type { FiltrosReporte } from '../../dominio/reporte/interfaces/filtros-reporte';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { ConfiguracionMicro } from '../configuracion/interfaces/configuracion-micro';
import type { RespuestaConLista } from './interfaces/respuesta-con-lista';

function elegirUrl(configuracion: ConfiguracionMicro, definicion: DefinicionReporte): string {
  return definicion.servicio === 'inventario' ? configuracion.apiInventarioUrl : configuracion.apiUrl;
}

// Adaptador HTTP del puerto LecturaReportes. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class LecturaReportesHttp implements LecturaReportes {
  private readonly http = inject(HttpClient);

  async obtenerTotal(definicion: DefinicionReporte, filtros: FiltrosReporte): Promise<number | null> {
    if (definicion.etiquetaTotal === undefined) {
      return null;
    }
    const url = `${elegirUrl(await obtenerConfiguracion(), definicion)}${definicion.ruta}`;
    const params = { ...armarParametrosApi(definicion, filtros), ...Object.fromEntries(armarParametros({ page: 0, limit: 1 })) };
    const respuesta = await firstValueFrom(this.http.get<RespuestaConLista>(url, { params }));
    return Number(respuesta.valorTotal);
  }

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
