import { Component, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { buscarPredeterminado, formatearDinero } from '@facturacion-frontend/comun';
import {
  AccionesFila, Boton, CampoTexto, DialogoFormulario, obligatorio, Selector, ValidarEnvio, type AccionTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import type { PagoComprobante } from '../../dominio/factura/interfaces/pago-comprobante';

const SIN_DATO = '—';

// Formas de pago de un comprobante: una tabla con lo ya agregado y un botón «Agregar» que abre los campos en un diálogo.
// Con una sola forma de pago su valor es el total del comprobante (no se escribe); con varias, se reparte a mano.
@Component({
  selector: 'micro-emision-comprobantes-pagos-comprobante',
  imports: [AccionesFila, Boton, CampoTexto, DialogoFormulario, ReactiveFormsModule, Selector, ValidarEnvio],
  templateUrl: './pagos-comprobante.html',
})
export class PagosComprobante {
  protected readonly fachada = inject(FachadaFactura);
  protected readonly dinero = formatearDinero;

  protected readonly mostrando = signal(false);
  protected readonly editando = signal<PagoComprobante | null>(null);
  protected readonly formulario = new FormGroup({
    formaPago: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    total: new FormControl<number | null>(null, [obligatorio]),
    plazo: new FormControl('', { nonNullable: true }),
    unidadTiempo: new FormControl('', { nonNullable: true }),
  });

  protected readonly opcionesForma = computed<readonly OpcionSelector[]>(() =>
    this.fachada.formasPago().map((forma) => ({ valor: forma.codigo, texto: `${forma.codigo} · ${forma.descripcion}` })),
  );
  protected readonly acciones = computed<readonly AccionTabla<PagoComprobante>[]>(() => [
    { etiqueta: 'Cambiar la forma de pago', icono: 'editar', ejecutar: (pago) => this.abrirEdicion(pago) },
    {
      etiqueta: 'Quitar la forma de pago',
      icono: 'eliminar',
      visible: () => this.fachada.pagosEfectivos().length > 1,
      ejecutar: (pago) => this.fachada.quitarPago(pago.clave),
    },
  ]);

  protected describirForma(pago: PagoComprobante): string {
    const forma = this.fachada.formasPago().find((opcion) => opcion.codigo === pago.formaPago);
    return forma ? `${forma.codigo} · ${forma.descripcion}` : pago.formaPago || SIN_DATO;
  }

  protected describirPlazo(pago: PagoComprobante): string {
    return pago.plazo ? `${pago.plazo} ${pago.unidadTiempo}`.trim() : SIN_DATO;
  }

  protected abrirNuevo(): void {
    this.editando.set(null);
    this.formulario.reset({ formaPago: buscarPredeterminado(this.fachada.formasPago())?.codigo ?? '', total: null, plazo: '', unidadTiempo: '' });
    this.formulario.controls.total.enable();
    this.mostrando.set(true);
  }

  protected cerrar(): void {
    this.mostrando.set(false);
    this.editando.set(null);
  }

  protected guardar(): void {
    const { formaPago, total, plazo, unidadTiempo } = this.formulario.getRawValue();
    const datos = { formaPago, total, plazo, unidadTiempo };
    const editando = this.editando();
    if (editando === null) {
      this.fachada.agregarPago(datos);
    } else {
      this.fachada.cambiarPago({ clave: editando.clave, ...datos });
    }
    this.cerrar();
  }

  private abrirEdicion(pago: PagoComprobante): void {
    this.editando.set(pago);
    const { formaPago, total, plazo, unidadTiempo } = pago;
    this.formulario.reset({ formaPago, total, plazo, unidadTiempo });
    // Con una sola forma de pago su valor es el total del comprobante: no se escribe.
    if (this.fachada.pagosEfectivos().length === 1) {
      this.formulario.controls.total.disable();
    } else {
      this.formulario.controls.total.enable();
    }
    this.mostrando.set(true);
  }
}
