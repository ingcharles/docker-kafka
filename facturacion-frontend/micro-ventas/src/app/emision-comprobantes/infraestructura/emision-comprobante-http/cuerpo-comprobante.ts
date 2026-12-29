import { type HttpClient, HttpHeaders } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import type { CampoAdicional } from '../../dominio/factura/interfaces/campo-adicional';
import type { Comprador } from '../../dominio/factura/interfaces/comprador';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { LineaComprobante } from '../../dominio/linea/interfaces/linea-comprobante';
import { obtenerConfiguracion } from '../configuracion/configuracion';
import type { RespuestaComprobante } from './interfaces/respuesta-comprobante';

const CABECERA_IDEMPOTENCIA = 'Idempotency-Key';
/** La API la agrega cuando responde una emisión anterior con la misma clave (expuesta por CORS). */
const CABECERA_REPETIDA = 'Idempotency-Replayed';
const VALOR_VERDADERO = 'true';

export function vacioANulo(texto: string): string | null {
  const limpio = texto.trim();
  return limpio === '' ? null : limpio;
}

/** EmpresaRequest: el emisor y el punto de venta con el que se emite. */
export function armarEmpresa(emisor: EmpresaEmisora, puntoVenta: PuntoVenta) {
  return {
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
  };
}

export function armarComprador(comprador: Comprador) {
  return {
    compradorTipoIdentificacion: comprador.tipoIdentificacion,
    compradorIdentificacion: comprador.identificacion.trim(),
    compradorRazonSocial: comprador.razonSocial.trim(),
    compradorDireccion: vacioANulo(comprador.direccion),
    compradorCorreo: vacioANulo(comprador.correo),
  };
}

/** Cada línea lleva sus impuestos explícitos: no depende de que la copia del ítem ya esté en comprobantes. */
export function armarDetalles(lineas: readonly LineaComprobante[]) {
  return lineas.map((linea) => ({
    itemId: linea.itemId,
    codigoPrincipal: linea.codigoPrincipal.trim(),
    codigoAuxiliar: vacioANulo(linea.codigoAuxiliar),
    descripcion: linea.descripcion.trim(),
    cantidad: linea.cantidad,
    precioUnitario: linea.precioUnitario,
    ...(linea.devuelveInventario ? { devuelveInventario: true } : {}),
    descuento: linea.descuento ?? 0,
    impuestos: linea.impuestos.map((impuesto) => ({
      codigo: impuesto.codigo,
      codigoPorcentaje: impuesto.codigoPorcentaje,
      tipoTarifa: impuesto.tipoTarifa,
    })),
  }));
}

export function armarAdicionales(adicionales: readonly CampoAdicional[]) {
  return adicionales.map((campo) => ({ nombre: campo.nombre.trim(), valor: campo.valor.trim() }));
}

/** POST de un comprobante con su clave de idempotencia; devuelve lo que la pantalla muestra del comprobante creado. */
export async function publicarComprobante(http: HttpClient, recurso: string, cuerpo: object, claveIdempotencia: string): Promise<ComprobanteEmitido> {
  const { apiUrl } = await obtenerConfiguracion();
  const respuesta = await firstValueFrom(
    http.post<RespuestaComprobante>(`${apiUrl}/${recurso}`, cuerpo, {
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
