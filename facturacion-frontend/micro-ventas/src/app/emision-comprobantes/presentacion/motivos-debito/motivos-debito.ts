import { Component, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Boton, obligatorio, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaNotaDebito } from '../../aplicacion/fachada-nota-debito/fachada-nota-debito';
import { MotivoCobro } from '../motivo-debito/motivo-debito';

// Los cobros de la nota de débito y el IVA que se calcula sobre su suma.
@Component({
  selector: 'micro-emision-comprobantes-motivos-debito',
  imports: [Boton, MotivoCobro, ReactiveFormsModule, Selector],
  templateUrl: './motivos-debito.html',
})
export class MotivosDebito {
  protected readonly fachada = inject(FachadaNotaDebito);

  protected readonly iva = new FormControl('', { nonNullable: true, validators: [obligatorio] });
  protected readonly opcionesIva = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tarifasIva().map((tarifa) => ({ valor: tarifa.codigoPorcentaje, texto: tarifa.descripcion })),
  );

  constructor() {
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.iva.markAsTouched();
      }
    });
    // La fachada manda: tras "otra nota" el combo vuelve a vacío sin avisar el cambio.
    effect(() => {
      if (this.iva.value !== this.fachada.codigoIva()) {
        this.iva.setValue(this.fachada.codigoIva(), { emitEvent: false });
      }
    });
    this.iva.valueChanges.pipe(takeUntilDestroyed()).subscribe((valor) => this.fachada.elegirIva(valor));
  }
}
