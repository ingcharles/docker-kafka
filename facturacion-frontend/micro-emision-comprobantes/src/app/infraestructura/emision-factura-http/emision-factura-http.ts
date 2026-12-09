import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { EmisionComprobante, SolicitudFactura } from '../../aplicacion/puertos';
import type { ComprobanteEmitido } from '../../dominio/emitido/emitido';
import { obtenerConfiguracion } from '../configuracion/configuracion';

const RECURSO = 'facturas';
const CABECERA_IDEMPOTENCIA = 'Idempotency-Key';
/** La API la agrega cuando responde una emisión anterior con la misma clave (expuesta por CORS). */
const CABECERA_REPETIDA = 'Idempotency-Replayed';
const VALOR_VERDADERO = 'true';

/** Lo que se usa de ComprobanteResponse. */
interface RespuestaComprobante {
  readonly id: string;
  readonly establecimiento: string;
  readonly puntoEmision: string;
  readonly secuencial: string;
  readonly estado: string;
  readonly importeTotal: number;
}

function vacioANulo(texto: string): string | null {
  const limpio = texto.trim();
  return limpio === '' ? null : limpio;
}

/** CrearFacturaRequest. Cada línea lleva sus impuestos explícitos: no depende de que la copia del ítem ya esté en comprobantes. */
function armarCuerpo({ emisor, puntoVenta, borrador }: SolicitudFactura) {
  return {
    empresa: {
      ruc: emisor.ruc,
      razonSocial: emisor.razonSocial,
      nombreComercial: emisor.nombreComercial,
      direccionMatriz: emisor.direccionMatriz,
      direccionEstablecimiento: puntoVenta.establecimiento.direccion,
      obligadoContabilidad: emisor.obligadoContabilidad,
      contribuyenteEspecial: emisor.contribuyenteEspecial,
      numeroContribuyenteEspecial: emisor.numeroContribuyenteEspecial,
      esGranContribuyente: emisor.esGranContribuyente,
      numeroResolucionGranContribuyente: emisor.numeroResolucionGranContribuyente,
      agenteRetencion: emisor.agenteRetencion,
      regimenRimpe: emisor.regimenRimpe,
      ambiente: emisor.ambiente,
      establecimiento: puntoVenta.establecimiento.codigo,
      puntoEmision: puntoVenta.puntoEmision.codigo,
    },
    compradorTipoIdentificacion: borrador.comprador.tipoIdentificacion,
    compradorIdentificacion: borrador.comprador.identificacion.trim(),
    compradorRazonSocial: borrador.comprador.razonSocial.trim(),
    compradorDireccion: vacioANulo(borrador.comprador.direccion),
    compradorCorreo: vacioANulo(borrador.comprador.correo),
    detalles: borrador.lineas.map((linea) => ({
      itemId: linea.itemId,
      codigoPrincipal: linea.codigoPrincipal.trim(),
      codigoAuxiliar: vacioANulo(linea.codigoAuxiliar),
      descripcion: linea.descripcion.trim(),
      cantidad: linea.cantidad,
      precioUnitario: linea.precioUnitario,
      descuento: linea.descuento ?? 0,
      impuestos: linea.impuestos.map((impuesto) => ({
        codigo: impuesto.codigo,
        codigoPorcentaje: impuesto.codigoPorcentaje,
        tipoTarifa: impuesto.tipoTarifa,
      })),
    })),
    pagos: borrador.pagos.map((pago) => ({
      formaPago: pago.formaPago,
      total: pago.total,
      plazo: vacioANulo(pago.plazo),
      unidadTiempo: vacioANulo(pago.unidadTiempo),
    })),
    campoAdicional: borrador.adicionales.map((campo) => ({ nombre: campo.nombre.trim(), valor: campo.valor.trim() })),
  };
}

// Estrategia de emisión de la factura (comprobantes-service, POST /facturas).
@Injectable()
export class EmisionFacturaHttp implements EmisionComprobante<SolicitudFactura> {
  private readonly http = inject(HttpClient);

  async emitir(solicitud: SolicitudFactura, claveIdempotencia: string): Promise<ComprobanteEmitido> {
    const { apiUrl } = await obtenerConfiguracion();
    const respuesta = await firstValueFrom(
      this.http.post<RespuestaComprobante>(`${apiUrl}/${RECURSO}`, armarCuerpo(solicitud), {
        headers: new HttpHeaders({ [CABECERA_IDEMPOTENCIA]: claveIdempotencia }),
        observe: 'response',
      }),
    );
    const comprobante = respuesta.body as RespuestaComprobante;
    return {
      id: comprobante.id,
      numero: `${comprobante.establecimiento}-${comprobante.puntoEmision}-${comprobante.secuencial}`,
      estado: comprobante.estado,
      importeTotal: Number(comprobante.importeTotal),
      repetida: respuesta.headers.get(CABECERA_REPETIDA) === VALOR_VERDADERO,
    };
  }
}
