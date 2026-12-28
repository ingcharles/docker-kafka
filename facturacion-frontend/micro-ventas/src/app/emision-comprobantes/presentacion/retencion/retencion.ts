import { VerRide } from '../ver-ride/ver-ride';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Alerta, Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { FachadaRetencion } from '../../aplicacion/fachada-retencion/fachada-retencion';
import { AMBIENTE_PRODUCCION, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalesComprobante } from '../adicionales-comprobante/adicionales-comprobante';
import { CompradorFactura } from '../comprador-factura/comprador-factura';
import { DatosRetencion } from '../datos-retencion/datos-retencion';
import { DocumentoDeRetencion } from '../documento-retencion/documento-retencion';
import { EmisorComprobante } from '../emisor-comprobante/emisor-comprobante';

const ETIQUETA_MIGA = 'Nueva retención';

// Pantalla "Nueva retención": el sujeto retenido, el período y los documentos sustento con sus retenciones. Su fachada se entrega
// también en lugar de la de la factura para que los componentes compartidos (emisor, sujeto, adicionales) usen la suya.
@Component({
  selector: 'micro-emision-comprobantes-retencion',
  imports: [Alerta, Avisos, AdicionalesComprobante, Boton, CompradorFactura, DatosRetencion, DocumentoDeRetencion, EmisorComprobante, VerRide],
  providers: [FachadaRetencion, { provide: FachadaFactura, useExisting: FachadaRetencion }],
  templateUrl: './retencion.html',
})
export class Retencion implements OnInit {
  protected readonly fachada = inject(FachadaRetencion);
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
      mensaje: `¿Emitir la retención ${describirPuntoVenta(puntoVenta)} por ${formatearDinero(this.fachada.totalRetenido())} a ${this.fachada.comprador().razonSocial}?`
        + (this.esProduccion() ? ' La empresa está en PRODUCCIÓN: el comprobante tiene validez tributaria.' : ''),
      etiquetaConfirmar: 'Emitir',
    });
    if (confirmada) {
      await this.fachada.emitir();
    }
  }
}
