import { VerRide } from '../ver-ride/ver-ride';
import { ImpresionTicket } from '../impresion-ticket/impresion-ticket';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Alerta, Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { FachadaNotaCredito } from '../../aplicacion/fachada-nota-credito/fachada-nota-credito';
import { AMBIENTE_PRODUCCION, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalesComprobante } from '../adicionales-comprobante/adicionales-comprobante';
import { CompradorFactura } from '../comprador-factura/comprador-factura';
import { DocumentoCorregido } from '../documento-modificado/documento-modificado';
import { EmisorComprobante } from '../emisor-comprobante/emisor-comprobante';
import { LineasFactura } from '../lineas-factura/lineas-factura';

const ETIQUETA_MIGA = 'Nueva nota de crédito';

// Pantalla "Nueva nota de crédito": reutiliza el emisor, el comprador y el detalle de la factura (la fachada de la nota extiende la
// de la factura y se entrega en su lugar a los componentes de esta pantalla) y agrega la factura que corrige y el motivo.
@Component({
  selector: 'micro-emision-comprobantes-nota-credito',
  imports: [Alerta, Avisos, AdicionalesComprobante, Boton, CompradorFactura, DocumentoCorregido, EmisorComprobante, LineasFactura, ImpresionTicket, VerRide],
  providers: [FachadaNotaCredito, { provide: FachadaFactura, useExisting: FachadaNotaCredito }],
  templateUrl: './nota-credito.html',
})
export class NotaCredito implements OnInit {
  protected readonly fachada = inject(FachadaNotaCredito);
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
      mensaje: `¿Emitir la nota de crédito ${describirPuntoVenta(puntoVenta)} por ${formatearDinero(this.fachada.totales().importeTotal)} sobre la factura ${this.fachada.documento().numero}?`
        + (this.esProduccion() ? ' La empresa está en PRODUCCIÓN: el comprobante tiene validez tributaria.' : ''),
      etiquetaConfirmar: 'Emitir',
    });
    if (confirmada) {
      await this.fachada.emitir();
    }
  }
}
