import { VerRide } from '../ver-ride/ver-ride';
import { Component, type OnInit, computed, inject } from '@angular/core';
import { Alerta, Avisos, Boton, ServicioConfirmacion } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { FachadaGuiaRemision } from '../../aplicacion/fachada-guia-remision/fachada-guia-remision';
import { AMBIENTE_PRODUCCION, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalesComprobante } from '../adicionales-comprobante/adicionales-comprobante';
import { DatosTransporte } from '../datos-transporte/datos-transporte';
import { DestinatarioDeGuia } from '../destinatario-guia/destinatario-guia';
import { EmisorComprobante } from '../emisor-comprobante/emisor-comprobante';

const ETIQUETA_MIGA = 'Nueva guía de remisión';

// Pantalla "Nueva guía de remisión": el transporte y los destinatarios con los bienes que se llevan a cada uno. No tiene comprador ni
// totales en dinero. Su fachada se entrega también en lugar de la de la factura para que los componentes compartidos (emisor,
// adicionales) usen la suya.
@Component({
  selector: 'micro-emision-comprobantes-guia-remision',
  imports: [Alerta, Avisos, AdicionalesComprobante, Boton, DatosTransporte, DestinatarioDeGuia, EmisorComprobante, VerRide],
  providers: [FachadaGuiaRemision, { provide: FachadaFactura, useExisting: FachadaGuiaRemision }],
  templateUrl: './guia-remision.html',
})
export class GuiaRemision implements OnInit {
  protected readonly fachada = inject(FachadaGuiaRemision);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly esProduccion = computed(() => this.fachada.empresa()?.ambiente === AMBIENTE_PRODUCCION);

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
    const destinatarios = this.fachada.destinatarios().length;
    const confirmada = await this.confirmacion.confirmar({
      mensaje: `¿Emitir la guía de remisión ${describirPuntoVenta(puntoVenta)} para ${destinatarios} ${destinatarios === 1 ? 'destinatario' : 'destinatarios'}?`
        + (this.esProduccion() ? ' La empresa está en PRODUCCIÓN: el comprobante tiene validez tributaria.' : ''),
      etiquetaConfirmar: 'Emitir',
    });
    if (confirmada) {
      await this.fachada.emitir();
    }
  }
}
