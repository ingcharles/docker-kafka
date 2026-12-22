import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AccionesSagas } from '../../aplicacion/interfaces/acciones-sagas';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { RespuestaReenvioMasivo } from './interfaces/respuesta-reenvio-masivo';

const SIN_CUERPO = null;

// Adaptador HTTP del puerto AccionesSagas.
@Injectable()
export class AccionesSagasHttp implements AccionesSagas {
  private readonly http = inject(HttpClient);

  async reintentar(comprobanteId: string): Promise<void> {
    const { apiSagasUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.post<unknown>(`${apiSagasUrl}/${encodeURIComponent(comprobanteId)}/retry`, SIN_CUERPO));
  }

  async reenviarCorreosFallidos(limite: number): Promise<number> {
    const { apiSagasUrl } = await obtenerConfiguracion();
    const respuesta = await firstValueFrom(this.http.post<RespuestaReenvioMasivo>(`${apiSagasUrl}/reenviar-notificaciones`, SIN_CUERPO, { params: { limite } }));
    return respuesta.solicitados;
  }
}
