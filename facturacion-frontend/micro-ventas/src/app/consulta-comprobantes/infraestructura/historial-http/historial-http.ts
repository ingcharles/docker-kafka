import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { LecturaHistorial } from '../../aplicacion/interfaces/lectura-historial';
import type { EnvioSri } from '../../dominio/historial/interfaces/envio-sri';
import type { Historial } from '../../dominio/historial/interfaces/historial';
import type { Notificacion } from '../../dominio/historial/interfaces/notificacion';
import type { Saga } from '../../dominio/historial/interfaces/saga';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import { obtenerONulo } from '../respuesta-ausente/respuesta-ausente';

// Historial de un comprobante desde tres servicios, en paralelo. Un 404 es "ese paso todavía no ocurrió".
@Injectable()
export class HistorialHttp implements LecturaHistorial {
  private readonly http = inject(HttpClient);

  async obtener(comprobanteId: string): Promise<Historial> {
    const { apiSagasUrl, apiSriUrl, apiNotificacionesUrl } = await obtenerConfiguracion();
    const id = encodeURIComponent(comprobanteId);
    const [saga, envio, notificacion] = await Promise.all([
      obtenerONulo(() => firstValueFrom(this.http.get<Saga>(`${apiSagasUrl}/${id}`))),
      obtenerONulo(() => firstValueFrom(this.http.get<EnvioSri>(`${apiSriUrl}/envios/comprobante/${id}`))),
      obtenerONulo(() => firstValueFrom(this.http.get<Notificacion>(`${apiNotificacionesUrl}/notificaciones/comprobante/${id}`))),
    ]);
    return { saga, envio, notificacion };
  }
}
