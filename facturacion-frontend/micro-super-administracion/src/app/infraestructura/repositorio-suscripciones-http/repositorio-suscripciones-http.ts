import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { armarParametros, ErrorApi, type ConsultaPagina, type Pagina } from '@facturacion-frontend/comun';
import { firstValueFrom } from 'rxjs';
import type { RepositorioSuscripciones } from '../../aplicacion/interfaces/repositorio-suscripciones';
import type { EmisorPlanes } from '../../dominio/suscripciones/interfaces/emisor-planes';
import type { FiltroSuscripciones } from '../../dominio/suscripciones/interfaces/filtro-suscripciones';
import type { NuevaSuscripcion } from '../../dominio/suscripciones/interfaces/nueva-suscripcion';
import type { NuevoPago } from '../../dominio/suscripciones/interfaces/nuevo-pago';
import type { PagoSuscripcion } from '../../dominio/suscripciones/interfaces/pago-suscripcion';
import type { Suscripcion } from '../../dominio/suscripciones/interfaces/suscripcion';
import { convertirAImporte } from '../../dominio/suscripciones/suscripciones';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import { ServicioTokenPlataforma } from '../token-plataforma/servicio-token-plataforma';

const RECURSO = 'suscripciones';
const ESTADO_NO_ENCONTRADO = 404;

// Adaptador HTTP del puerto RepositorioSuscripciones, con el token de plataforma.
@Injectable()
export class RepositorioSuscripcionesHttp implements RepositorioSuscripciones {
  private readonly http = inject(HttpClient);
  private readonly tokenPlataforma = inject(ServicioTokenPlataforma);

  async listar(consulta: ConsultaPagina, filtros: FiltroSuscripciones): Promise<Pagina<Suscripcion>> {
    return firstValueFrom(
      this.http.get<Pagina<Suscripcion>>(await this.armarRuta(), {
        params: Object.fromEntries(armarParametros(consulta, { ...filtros })),
        headers: await this.tokenPlataforma.obtenerCabeceras(),
      }),
    );
  }

  async crear(datos: NuevaSuscripcion): Promise<void> {
    await this.enviar(await this.armarRuta(), {
      ...datos,
      establecimiento: datos.establecimiento || null,
      compradorDireccion: datos.compradorDireccion.trim() || null,
      compradorCorreo: datos.compradorCorreo.trim() || null,
    });
  }

  async listarEstablecimientos(ruc: string): Promise<readonly string[]> {
    return firstValueFrom(
      this.http.get<readonly string[]>(await this.armarRuta('establecimientos'), {
        params: { ruc },
        headers: await this.tokenPlataforma.obtenerCabeceras(),
      }),
    );
  }

  async registrarPago(id: string, pago: NuevoPago): Promise<void> {
    await this.enviar(await this.armarRuta(id, 'pagos'), {
      formaPago: pago.formaPago,
      valor: convertirAImporte(pago.valor),
      valorRetenido: convertirAImporte(pago.valorRetenido),
      referencia: pago.referencia.trim() || null,
      pagadoEn: pago.pagadoEn || null,
    });
  }

  async listarPagos(id: string): Promise<readonly PagoSuscripcion[]> {
    return firstValueFrom(
      this.http.get<readonly PagoSuscripcion[]>(await this.armarRuta(id, 'pagos'), { headers: await this.tokenPlataforma.obtenerCabeceras() }),
    );
  }

  async anular(id: string): Promise<void> {
    await this.enviar(await this.armarRuta(id, 'anulacion'), null);
  }

  async obtenerEmisor(): Promise<EmisorPlanes | null> {
    try {
      return await firstValueFrom(
        this.http.get<EmisorPlanes>(await this.armarRuta('emisor'), { headers: await this.tokenPlataforma.obtenerCabeceras() }),
      );
    } catch (error) {
      if (error instanceof ErrorApi && error.estado === ESTADO_NO_ENCONTRADO) {
        return null;
      }
      throw error;
    }
  }

  async guardarEmisor(emisor: EmisorPlanes): Promise<void> {
    await firstValueFrom(
      this.http.put<unknown>(await this.armarRuta('emisor'), emisor, { headers: await this.tokenPlataforma.obtenerCabeceras() }),
    );
  }

  private async enviar(ruta: string, cuerpo: unknown): Promise<void> {
    await firstValueFrom(this.http.post<unknown>(ruta, cuerpo, { headers: await this.tokenPlataforma.obtenerCabeceras() }));
  }

  /** Es recurso hermano de `.../catalogos` en comprobantes-service: no necesita otra variable de entorno. */
  private async armarRuta(...partes: readonly string[]): Promise<string> {
    const { apiCatalogosUrl } = await obtenerConfiguracion();
    const base = apiCatalogosUrl.slice(0, apiCatalogosUrl.lastIndexOf('/'));
    return [base, RECURSO, ...partes.map(encodeURIComponent)].join('/');
  }
}
