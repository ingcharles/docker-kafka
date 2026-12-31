import { Injectable, computed, inject, signal } from '@angular/core';
import { buscarPredeterminado, obtenerHoyEcuador, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import {
  DESTINATARIO_VACIO, DETALLE_VACIO, armarTransporteInicial, contarBienes, validarGuiaRemision,
} from '../../dominio/guia-remision/guia-remision';
import type { BorradorGuiaRemision } from '../../dominio/guia-remision/interfaces/borrador-guia-remision';
import type { DestinatarioGuia } from '../../dominio/guia-remision/interfaces/destinatario-guia';
import type { DetalleGuia } from '../../dominio/guia-remision/interfaces/detalle-guia';
import type { TransporteGuia } from '../../dominio/guia-remision/interfaces/transporte-guia';
import type { DatosDestinatarioGuia } from '../../dominio/guia-remision/tipos/datos-destinatario-guia';
import { FachadaFactura } from '../fachada-factura/fachada-factura';
import { CATALOGOS_SRI, EMISION_GUIA_REMISION, BUSQUEDA_FACTURAS } from '../puertos';

export const AVISO_GUIA_EMITIDA = 'Guía de remisión emitida. Se firma y se envía al SRI en segundo plano.';
export const AVISO_GUIA_REPETIDA = 'Esta guía de remisión ya se había emitido: no se creó otra.';

// Caso de uso "emitir una guía de remisión": el transporte, los destinatarios y los bienes que se llevan a cada uno. No tiene comprador ni
// valores. Extiende a la factura para reutilizar el emisor, los adicionales y la emisión idempotente; se emite por su propio puerto.
@Injectable()
export class FachadaGuiaRemision extends FachadaFactura {
  private readonly catalogosGuia = inject(CATALOGOS_SRI);
  private readonly emisionGuia = inject(EMISION_GUIA_REMISION);
  private readonly facturasEmitidas = inject(BUSQUEDA_FACTURAS);
  private siguienteClaveDestinatario = 1;
  private siguienteClaveDetalle = 1;

  readonly transporte = signal<TransporteGuia>(armarTransporteInicial(obtenerHoyEcuador()));
  readonly destinatarios = signal<readonly DestinatarioGuia[]>([]);
  readonly tiposComprobante = signal<readonly OpcionCatalogo[]>([]);
  readonly totalBienes = computed(() => contarBienes(this.destinatarios()));

  protected override readonly avisoEmitido: string = AVISO_GUIA_EMITIDA;
  protected override readonly avisoRepetido: string = AVISO_GUIA_REPETIDA;

  override async cargar(): Promise<void> {
    await super.cargar();
    try {
      this.tiposComprobante.set(await this.catalogosGuia.listarTiposComprobante());
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  protected override aplicarPredeterminados(): void {
    super.aplicarPredeterminados();
    const tipo = buscarPredeterminado(this.tiposIdentificacion())?.codigo;
    if (tipo !== undefined && this.transporte().tipoIdentificacion === '') {
      this.transporte.update((transporte) => ({ ...transporte, tipoIdentificacion: tipo }));
    }
  }

  cambiarTransporte(transporte: TransporteGuia): void {
    this.transporte.set(transporte);
  }

  agregarDestinatario(): void {
    this.destinatarios.update((destinatarios) => [...destinatarios, { ...DESTINATARIO_VACIO, clave: this.siguienteClaveDestinatario++ }]);
  }

  cambiarDestinatario(datos: DatosDestinatarioGuia): void {
    this.actualizarDestinatario(datos.clave, (destinatario) => ({ ...destinatario, ...datos }));
  }

  quitarDestinatario(clave: number): void {
    this.destinatarios.update((destinatarios) => destinatarios.filter((destinatario) => destinatario.clave !== clave));
  }

  /** Los bienes de la factura que sustenta el traslado; no pisa los que ya se hayan escrito. */
  async copiarBienesDeFactura(claveDestinatario: number, facturaId: string): Promise<void> {
    try {
      const lineas = await this.facturasEmitidas.obtenerLineas(facturaId);
      this.actualizarDestinatario(claveDestinatario, (destinatario) =>
        destinatario.detalles.length > 0
          ? destinatario
          : {
              ...destinatario,
              detalles: lineas.map((linea) => ({ clave: this.siguienteClaveDetalle++, codigoPrincipal: linea.codigoPrincipal, descripcion: linea.descripcion, cantidad: linea.cantidad })),
            },
      );
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  agregarDetalle(claveDestinatario: number): void {
    this.actualizarDestinatario(claveDestinatario, (destinatario) => ({
      ...destinatario,
      detalles: [...destinatario.detalles, { ...DETALLE_VACIO, clave: this.siguienteClaveDetalle++ }],
    }));
  }

  cambiarDetalle(claveDestinatario: number, detalle: DetalleGuia): void {
    this.actualizarDestinatario(claveDestinatario, (destinatario) => ({
      ...destinatario,
      detalles: destinatario.detalles.map((actual) => (actual.clave === detalle.clave ? detalle : actual)),
    }));
  }

  quitarDetalle(claveDestinatario: number, clave: number): void {
    this.actualizarDestinatario(claveDestinatario, (destinatario) => ({ ...destinatario, detalles: destinatario.detalles.filter((detalle) => detalle.clave !== clave) }));
  }

  /** La guía tal como se enviaría. */
  armarBorradorGuia(): BorradorGuiaRemision {
    return { transporte: this.transporte(), destinatarios: this.destinatarios(), adicionales: this.adicionales() };
  }

  protected override armarErrores(): string[] {
    return validarGuiaRemision(this.armarBorradorGuia(), obtenerHoyEcuador());
  }

  protected override enviar(emisor: EmpresaEmisora, puntoVenta: PuntoVenta, clave: string): Promise<ComprobanteEmitido> {
    return this.emisionGuia.emitir({ emisor, puntoVenta, borrador: this.armarBorradorGuia() }, clave);
  }

  override nuevoComprobante(): void {
    super.nuevoComprobante();
    this.destinatarios.set([]);
    this.transporte.set(armarTransporteInicial(obtenerHoyEcuador()));
    this.aplicarPredeterminados();
  }

  private actualizarDestinatario(clave: number, cambiar: (destinatario: DestinatarioGuia) => DestinatarioGuia): void {
    this.destinatarios.update((destinatarios) => destinatarios.map((destinatario) => (destinatario.clave === clave ? cambiar(destinatario) : destinatario)));
  }
}
