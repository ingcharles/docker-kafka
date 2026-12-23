import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import {
  AccionesFila, Boton, CampoTexto, DialogoFormulario, obligatorio, Selector, ValidarEnvio, type AccionTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaNotaDebito } from '../../aplicacion/fachada-nota-debito/fachada-nota-debito';
import type { MotivoDebito } from '../../dominio/nota-debito/interfaces/motivo-debito';

// Los cobros de la nota de débito (tabla + botón «Agregar motivo» que abre los campos en un diálogo) y el IVA que se
// calcula sobre su suma.
@Component({
  selector: 'micro-emision-comprobantes-motivos-debito',
  imports: [AccionesFila, Boton, CampoTexto, DialogoFormulario, ReactiveFormsModule, Selector, ValidarEnvio],
  templateUrl: './motivos-debito.html',
})
export class MotivosDebito {
  protected readonly fachada = inject(FachadaNotaDebito);
  protected readonly dinero = formatearDinero;

  protected readonly iva = new FormControl('', { nonNullable: true, validators: [obligatorio] });
  protected readonly opcionesIva = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tarifasIva().map((tarifa) => ({ valor: tarifa.codigoPorcentaje, texto: tarifa.descripcion })),
  );

  protected readonly mostrando = signal(false);
  protected readonly editando = signal<MotivoDebito | null>(null);
  protected readonly formulario = new FormGroup({
    razon: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    valor: new FormControl<number | null>(null, [obligatorio]),
  });
  protected readonly acciones = computed<readonly AccionTabla<MotivoDebito>[]>(() => [
    { etiqueta: 'Cambiar el motivo', icono: 'editar', ejecutar: (motivo) => this.abrirEdicion(motivo) },
    { etiqueta: 'Quitar el motivo', icono: 'eliminar', ejecutar: (motivo) => this.fachada.quitarMotivo(motivo.clave) },
  ]);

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

  protected abrirNuevo(): void {
    this.editando.set(null);
    this.formulario.reset({ razon: '', valor: null });
    this.mostrando.set(true);
  }

  protected cerrar(): void {
    this.mostrando.set(false);
    this.editando.set(null);
  }

  protected guardar(): void {
    const datos = this.formulario.getRawValue();
    const editando = this.editando();
    if (editando === null) {
      this.fachada.agregarMotivo(datos);
    } else {
      this.fachada.cambiarMotivo({ clave: editando.clave, ...datos });
    }
    this.cerrar();
  }

  private abrirEdicion(motivo: MotivoDebito): void {
    this.editando.set(motivo);
    this.formulario.reset({ razon: motivo.razon, valor: motivo.valor });
    this.mostrando.set(true);
  }
}
