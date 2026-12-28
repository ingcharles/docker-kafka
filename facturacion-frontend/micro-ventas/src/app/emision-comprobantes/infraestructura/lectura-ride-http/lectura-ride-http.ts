import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { LecturaRide } from '../../aplicacion/interfaces/lectura-ride';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'comprobantes';

// Adaptador HTTP del RIDE (comprobantes-service, GET /comprobantes/{id}/ride).
@Injectable()
export class LecturaRideHttp implements LecturaRide {
  private readonly http = inject(HttpClient);

  async obtener(id: string): Promise<Blob> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get(`${apiUrl}/${RECURSO}/${encodeURIComponent(id)}/ride`, { responseType: 'blob' }));
  }
}
