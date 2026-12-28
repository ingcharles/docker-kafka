import { VerRide } from '../ver-ride/ver-ride';
import { ImpresionTicket } from '../impresion-ticket/impresion-ticket';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Alerta, Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { FachadaNotaCredito } from '../../aplicacion/fachada-nota-credito/fachada-nota-credito';
import { FachadaNotaDebito } from '../../aplicacion/fachada-nota-debito/fachada-nota-debito';
import { AMBIENTE_PRODUCCION, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalesComprobante } from '../adicionales-comprobante/adicionales-comprobante';
import { CompradorFactura } from '../comprador-factura/comprador-factura';
import { DocumentoCorregido } from '../documento-modificado/documento-modificado';
import { EmisorComprobante } from '../emisor-comprobante/emisor-comprobante';
import { MotivosDebito } from '../motivos-debito/motivos-debito';

const ETIQUETA_MIGA = 'Nueva nota de débito';

// Pantalla "Nueva nota de débito": el mismo emisor, comprador y factura de referencia que la nota de crédito, con motivos de
// cobro en lugar de líneas. Su fachada se entrega también en lugar de la de la factura y la de la nota de crédito.
@Component({
  selector: 'micro-emision-comprobantes-nota-debito',
  imports: [Alerta, Avisos, AdicionalesComprobante, Boton, CompradorFactura, DocumentoCorregido, EmisorComprobante, MotivosDebito, ImpresionTicket, VerRide],
  providers: [
    FachadaNotaDebito,
    { provide: FachadaNotaCredito, useExisting: FachadaNotaDebito },
    { provide: FachadaFactura, useExisting: FachadaNotaDebito },
  ],
  templateUrl: './nota-debito.html',
})
export class NotaDebito implements OnInit {
  protected readonly fachada = inject(FachadaNotaDebito);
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
      mensaje: `¿Emitir la nota de débito ${describirPuntoVenta(puntoVenta)} por ${formatearDinero(this.fachada.totalesDebito().importeTotal)} sobre la factura ${this.fachada.documento().numero}?`
        + (this.esProduccion() ? ' La empresa está en PRODUCCIÓN: el comprobante tiene validez tributaria.' : ''),
      etiquetaConfirmar: 'Emitir',
    });
    if (confirmada) {
      await this.fachada.emitir();
    }
  }
}
