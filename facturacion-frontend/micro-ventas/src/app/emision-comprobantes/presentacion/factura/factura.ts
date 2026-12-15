import { Component, type OnInit, computed, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Boton, Selector, ServicioConfirmacion, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { AMBIENTE_PRODUCCION, armarLeyendasEmisor, describirPuntoVenta } from '../../dominio/emisor/emisor';
import { AdicionalFactura } from '../adicional-factura/adicional-factura';
import { CompradorFactura } from '../comprador-factura/comprador-factura';
import { LineasFactura } from '../lineas-factura/lineas-factura';
import { PagoFactura } from '../pago-factura/pago-factura';

const ETIQUETA_MIGA = 'Nueva factura';

// Pantalla "Nueva factura": punto de venta, comprador, detalle, pagos e información adicional; muestra los totales tal
// como los calculará el servidor y emite tras confirmar.
@Component({
  selector: 'micro-emision-comprobantes-factura',
  imports: [AdicionalFactura, Boton, CompradorFactura, LineasFactura, PagoFactura, ReactiveFormsModule, Selector],
  templateUrl: './factura.html',
})
export class Factura implements OnInit {
  protected readonly fachada = inject(FachadaFactura);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly establecimiento = new FormControl('', { nonNullable: true });
  protected readonly puntoEmision = new FormControl('', { nonNullable: true });
  protected readonly opcionesEstablecimiento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.establecimientos().map((opcion) => ({ valor: opcion.id, texto: `${opcion.codigo} · ${opcion.direccion}` })),
  );
  protected readonly opcionesPunto = computed<readonly OpcionSelector[]>(() =>
    this.fachada.puntos().map((opcion) => ({ valor: opcion.id, texto: opcion.descripcion ? `${opcion.codigo} · ${opcion.descripcion}` : opcion.codigo })),
  );
  protected readonly esProduccion = computed(() => this.fachada.empresa()?.ambiente === AMBIENTE_PRODUCCION);
  protected readonly dinero = formatearDinero;
  protected readonly leyendasEmisor = armarLeyendasEmisor;

  constructor() {
    this.establecimiento.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => void this.elegirEstablecimiento());
    this.puntoEmision.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.elegirPunto());
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(ETIQUETA_MIGA);
    void this.fachada.cargarPermisos();
    void this.cargar();
  }

  private async elegirEstablecimiento(): Promise<void> {
    await this.fachada.elegirEstablecimiento(this.establecimiento.value);
    this.puntoEmision.setValue(this.fachada.puntoEmision()?.id ?? '', { emitEvent: false });
  }

  private elegirPunto(): void {
    this.fachada.elegirPunto(this.puntoEmision.value);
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

  private async cargar(): Promise<void> {
    await this.fachada.cargar();
    this.establecimiento.setValue(this.fachada.establecimiento()?.id ?? '', { emitEvent: false });
    this.puntoEmision.setValue(this.fachada.puntoEmision()?.id ?? '', { emitEvent: false });
  }
}
