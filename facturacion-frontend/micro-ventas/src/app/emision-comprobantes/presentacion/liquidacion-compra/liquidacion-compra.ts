import { VerRide } from '../ver-ride/ver-ride';
import { ImpresionTicket } from '../impresion-ticket/impresion-ticket';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Alerta, Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { FachadaLiquidacionCompra } from '../../aplicacion/fachada-liquidacion-compra/fachada-liquidacion-compra';
import { AMBIENTE_PRODUCCION, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalesComprobante } from '../adicionales-comprobante/adicionales-comprobante';
import { CompradorFactura } from '../comprador-factura/comprador-factura';
import { EmisorComprobante } from '../emisor-comprobante/emisor-comprobante';
import { LineasFactura } from '../lineas-factura/lineas-factura';
import { PagosComprobante } from '../pagos-comprobante/pagos-comprobante';

const ETIQUETA_MIGA = 'Nueva liquidación de compra';

// Pantalla "Nueva liquidación de compra": igual que la factura, con el proveedor en lugar del comprador. Su fachada se
// entrega también en lugar de la de la factura para que los componentes compartidos usen la suya.
@Component({
  selector: 'micro-emision-comprobantes-liquidacion-compra',
  imports: [Alerta, Avisos, AdicionalesComprobante, Boton, CompradorFactura, EmisorComprobante, LineasFactura, PagosComprobante, ImpresionTicket, VerRide],
  providers: [FachadaLiquidacionCompra, { provide: FachadaFactura, useExisting: FachadaLiquidacionCompra }],
  templateUrl: './liquidacion-compra.html',
})
export class LiquidacionCompra implements OnInit {
  protected readonly fachada = inject(FachadaLiquidacionCompra);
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
    const confirmada = await this.confirmacion.confirmar({
      mensaje: `¿Emitir la liquidación de compra ${describirPuntoVenta(puntoVenta)} por ${formatearDinero(this.fachada.totales().importeTotal)} al proveedor ${this.fachada.comprador().razonSocial}?`
        + (this.esProduccion() ? ' La empresa está en PRODUCCIÓN: el comprobante tiene validez tributaria.' : ''),
      etiquetaConfirmar: 'Emitir',
    });
    if (confirmada) {
      await this.fachada.emitir();
    }
  }
}
