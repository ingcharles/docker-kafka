import { Component, DestroyRef, type OnInit, computed, effect, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Boton, CampoTexto, obligatorio, Selector, type OpcionSelector, ValidarEnvio } from '@facturacion-frontend/ui';
import { FachadaFactura } from '../../aplicacion/fachada-factura/fachada-factura';
import { calcularSubtotalLinea } from '../../dominio/calculo/calculo';
import { aCalculable } from '../../dominio/linea/linea';
import type { LineaComprobante } from '../../dominio/linea/interfaces/linea-comprobante';

const DEVUELTA = 'SI';

// Una línea editable de la factura. El formulario empieza con los datos de la línea y avisa cada cambio a la fachada.
@Component({
  selector: 'micro-emision-comprobantes-linea-factura',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, ValidarEnvio],
  templateUrl: './linea-factura.html',
})
export class LineaFactura implements OnInit {
  protected readonly fachada = inject(FachadaFactura);
  private readonly destruccion = inject(DestroyRef);
  readonly linea = input.required<LineaComprobante>();
  readonly numero = input.required<number>();
  readonly guardado = output<void>();

  protected readonly formulario = new FormGroup({
    codigoPrincipal: new FormControl('', { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    cantidad: new FormControl<number | null>(null, [obligatorio]),
    precioUnitario: new FormControl<number | null>(null, [obligatorio]),
    descuento: new FormControl<number | null>(null),
    codigoPorcentajeIva: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    devolucion: new FormControl('', { nonNullable: true }),
  });
  protected readonly opcionesDevolucion: readonly OpcionSelector[] = [
    { valor: '', texto: 'No: es un descuento o una corrección' },
    { valor: DEVUELTA, texto: 'Sí: el cliente la devolvió' },
  ];
  protected readonly opcionesIva = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tarifasIva().map((tarifa) => ({ valor: tarifa.codigoPorcentaje, texto: tarifa.descripcion })),
  );
  protected readonly subtotal = computed(() => formatearDinero(calcularSubtotalLinea(aCalculable(this.linea()))));
  protected readonly prefijo = computed(() => `linea-${this.linea().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });
  }

  ngOnInit(): void {
    const linea = this.linea();
    this.formulario.setValue({
      codigoPrincipal: linea.codigoPrincipal,
      descripcion: linea.descripcion,
      cantidad: linea.cantidad,
      precioUnitario: linea.precioUnitario,
      descuento: linea.descuento,
      codigoPorcentajeIva: linea.codigoPorcentajeIva,
      devolucion: linea.devuelveInventario ? DEVUELTA : '',
    });
    if (linea.itemId) {
      // El código y la clasificación de IVA son del ítem de inventario; se cambian allá.
      this.formulario.controls.codigoPrincipal.disable({ emitEvent: false });
      this.formulario.controls.codigoPorcentajeIva.disable({ emitEvent: false });
    }
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => {
        const { devolucion, ...cambios } = this.formulario.getRawValue();
        this.fachada.cambiarLinea(linea.clave, { ...cambios, devuelveInventario: devolucion === DEVUELTA });
      });
  }
}
