import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { LecturaSagas } from '../../aplicacion/interfaces/lectura-sagas';
import type { FiltroSagas } from '../../dominio/saga/interfaces/filtro-sagas';
import type { Saga } from '../../dominio/saga/interfaces/saga';
import { obtenerConfiguracion } from '../configuracion/configuracion';

// Adaptador HTTP del puerto LecturaSagas. Token, trazas y errores los ponen los interceptores.
@Injectable()
export class LecturaSagasHttp implements LecturaSagas {
  private readonly http = inject(HttpClient);

  async listar(consulta: ConsultaPagina, filtros: FiltroSagas): Promise<Pagina<Saga>> {
    const { apiSagasUrl } = await obtenerConfiguracion();
    const params = Object.fromEntries(armarParametros(consulta, { ...filtros }));
    return firstValueFrom(this.http.get<Pagina<Saga>>(apiSagasUrl, { params }));
  }

  async obtener(comprobanteId: string): Promise<Saga> {
    const { apiSagasUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<Saga>(`${apiSagasUrl}/${encodeURIComponent(comprobanteId)}`));
  }
}
