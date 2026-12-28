import { VerRide } from '../ver-ride/ver-ride';
import { ImpresionTicket } from '../impresion-ticket/impresion-ticket';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Alerta, Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { AMBIENTE_PRODUCCION, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalesComprobante } from '../adicionales-comprobante/adicionales-comprobante';
import { CompradorFactura } from '../comprador-factura/comprador-factura';
import { EmisorComprobante } from '../emisor-comprobante/emisor-comprobante';
import { LineasFactura } from '../lineas-factura/lineas-factura';
import { PagosComprobante } from '../pagos-comprobante/pagos-comprobante';

const ETIQUETA_MIGA = 'Nueva factura';

// Pantalla "Nueva factura": punto de venta, comprador, detalle, pagos e información adicional; muestra los totales tal
// como los calculará el servidor y emite tras confirmar.
@Component({
  selector: 'micro-emision-comprobantes-factura',
  imports: [Alerta, Avisos, AdicionalesComprobante, Boton, CompradorFactura, EmisorComprobante, LineasFactura, PagosComprobante, ImpresionTicket, VerRide],
  templateUrl: './factura.html',
})
export class Factura implements OnInit {
  protected readonly fachada = inject(FachadaFactura);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly esProduccion = computed(() => this.fachada.empresa()?.ambiente === AMBIENTE_PRODUCCION);
  protected readonly dinero = formatearDinero;

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(ETIQUETA_MIGA);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
  }

  protected async emitir(): Promise<void> {
    const puntoVenta = this.fachada.puntoVenta();
    if (!this.fachada.validar() || !puntoVenta) {
      return;
    }
    const comprador = this.fachada.comprador();
    const confirmada = await this.confirmacion.confirmar({
      mensaje: `¿Emitir la factura ${describirPuntoVenta(puntoVenta)} por ${formatearDinero(this.fachada.totales().importeTotal)} a ${comprador.razonSocial}?`
        + (this.esProduccion() ? ' La empresa está en PRODUCCIÓN: el comprobante tiene validez tributaria.' : ''),
      etiquetaConfirmar: 'Emitir',
    });
    if (confirmada) {
      await this.fachada.emitir();
    }
  }

}
