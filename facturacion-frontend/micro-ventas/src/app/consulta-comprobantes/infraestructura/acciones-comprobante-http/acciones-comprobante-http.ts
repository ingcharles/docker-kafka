import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { AccionesComprobante } from '../../aplicacion/interfaces/acciones-comprobante';
import type { CondicionAnulacion } from '../../dominio/comprobante/interfaces/condicion-anulacion';
import type { DatosAnulacion } from '../../dominio/comprobante/interfaces/datos-anulacion';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { RespuestaReenvioMasivo } from './interfaces/respuesta-reenvio-masivo';

const SIN_CUERPO = null;

// Acciones sobre un comprobante emitido; cada una va al servicio que la resuelve.
@Injectable()
export class AccionesComprobanteHttp implements AccionesComprobante {
  private readonly http = inject(HttpClient);

  async reenviarCorreo(id: string): Promise<void> {
    const { apiUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.post<unknown>(`${apiUrl}/comprobantes/${encodeURIComponent(id)}/reenviar-correo`, SIN_CUERPO));
  }

  async consultarAnulacion(id: string): Promise<CondicionAnulacion> {
    const { apiUrl } = await obtenerConfiguracion();
    return firstValueFrom(this.http.get<CondicionAnulacion>(`${apiUrl}/comprobantes/${encodeURIComponent(id)}/anulacion`));
  }

  async anular(id: string, datos: DatosAnulacion): Promise<void> {
    const { apiUrl } = await obtenerConfiguracion();
    const cuerpo = { motivo: datos.motivo.trim(), fechaAnulacion: datos.fechaAnulacion || null, aceptadaPorReceptor: datos.aceptadaPorReceptor };
    await firstValueFrom(this.http.post<unknown>(`${apiUrl}/comprobantes/${encodeURIComponent(id)}/anulacion`, cuerpo));
  }

  async reintentar(id: string): Promise<void> {
    const { apiSagasUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.post<unknown>(`${apiSagasUrl}/${encodeURIComponent(id)}/retry`, SIN_CUERPO));
  }

  async reenviarCorreosFallidos(limite: number): Promise<number> {
    const { apiSagasUrl } = await obtenerConfiguracion();
    const respuesta = await firstValueFrom(this.http.post<RespuestaReenvioMasivo>(`${apiSagasUrl}/reenviar-notificaciones`, SIN_CUERPO, { params: { limite } }));
    return respuesta.solicitados;
  }

  async reabrirConsulta(id: string): Promise<void> {
    const { apiSriUrl } = await obtenerConfiguracion();
    await firstValueFrom(this.http.post<unknown>(`${apiSriUrl}/envios/comprobante/${encodeURIComponent(id)}/reabrir-consulta`, SIN_CUERPO));
  }
}
