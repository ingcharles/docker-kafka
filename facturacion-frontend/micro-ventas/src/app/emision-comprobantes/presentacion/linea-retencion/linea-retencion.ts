import { Component, DestroyRef, type OnInit, computed, effect, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero } from '@facturacion-frontend/comun';
import { Boton, CampoTexto, obligatorio, Selector, type OpcionSelector, ValidarEnvio } from '@facturacion-frontend/ui';
import { FachadaRetencion } from '../../aplicacion/fachada-retencion/fachada-retencion';
import type { LineaRetencion } from '../../dominio/retencion/interfaces/linea-retencion';
import { admiteRango, buscarCodigoRetencion, calcularValorRetenido } from '../../dominio/retencion/retencion';

// Una retención del documento: impuesto, código de retención, base y porcentaje. Con códigos en el catálogo el código se elige y su
// porcentaje es el del catálogo y no se escribe; si el código admite un rango (el SRI publica varios porcentajes) o el impuesto no tiene
// códigos cargados, el porcentaje lo escribe el usuario. El valor retenido siempre se calcula.
@Component({
  selector: 'micro-emision-comprobantes-linea-retencion',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, ValidarEnvio],
  templateUrl: './linea-retencion.html',
})
export class LineaDeRetencion implements OnInit {
  protected readonly fachada = inject(FachadaRetencion);
  private readonly destruccion = inject(DestroyRef);
  readonly documento = input.required<number>();
  readonly linea = input.required<LineaRetencion>();
  readonly numero = input.required<number>();
  readonly guardado = output<void>();

  protected readonly formulario = new FormGroup({
    impuestoCodigo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    codigoRetencion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    base: new FormControl<number | null>(null, [obligatorio]),
    porcentaje: new FormControl<number | null>(null, [obligatorio]),
  });
  protected readonly opcionesImpuesto = computed<readonly OpcionSelector[]>(() =>
    this.fachada.impuestosRetenidos().map((impuesto) => ({ valor: impuesto.codigo, texto: impuesto.descripcion })),
  );
  protected readonly codigos = computed(() => this.fachada.codigosDe(this.linea().impuestoCodigo));
  protected readonly opcionesCodigo = computed<readonly OpcionSelector[]>(() =>
    this.codigos().map((fila) => ({ valor: fila.codigo, texto: `${fila.codigo} · ${fila.descripcion}` })),
  );
  /** Con códigos en el catálogo el código se elige de la lista; sin ellos se escribe. */
  protected readonly codigoDelCatalogo = computed(() => this.codigos().length > 0);
  private readonly codigoElegido = computed(() => buscarCodigoRetencion(this.codigos(), this.linea().impuestoCodigo, this.linea().codigoRetencion));
  /** El porcentaje es el del código elegido, salvo que el código admita un rango o no haya catálogo. */
  protected readonly porcentajeDelCatalogo = computed(() => {
    const fila = this.codigoElegido();
    return this.codigoDelCatalogo() && (fila === undefined || !admiteRango(fila));
  });
  protected readonly etiquetaPorcentaje = computed(() => {
    const fila = this.codigoElegido();
    return fila !== undefined && admiteRango(fila) ? `Porcentaje a retener (de ${fila.porcentaje} a ${fila.porcentajeMaximo})` : 'Porcentaje a retener';
  });
  protected readonly valorRetenido = computed(() => formatearDinero(calcularValorRetenido(this.linea().base, this.linea().porcentaje)));
  protected readonly prefijo = computed(() => `retencion-${this.documento()}-retenido-${this.linea().clave}`);

  constructor() {
    // Al intentar emitir, los campos con error de esta fila se marcan en rojo.
    effect(() => {
      if (this.fachada.intentosValidacion() > 0) {
        this.formulario.markAllAsTouched();
      }
    });

    // La fachada manda: al cambiar de impuesto o de código, el código, la base sugerida y el porcentaje del catálogo llegan aquí sin volver a avisar el cambio.
    effect(() => {
      const { impuestoCodigo, codigoRetencion, base, porcentaje } = this.linea();
      const actual = this.formulario.getRawValue();
      if (actual.impuestoCodigo !== impuestoCodigo || actual.codigoRetencion !== codigoRetencion || actual.base !== base || actual.porcentaje !== porcentaje) {
        this.formulario.setValue({ impuestoCodigo, codigoRetencion, base, porcentaje }, { emitEvent: false });
      }
    });
  }

  ngOnInit(): void {
    this.formulario.valueChanges
      .pipe(takeUntilDestroyed(this.destruccion))
      .subscribe(() => this.fachada.cambiarRetencion(this.documento(), { clave: this.linea().clave, ...this.formulario.getRawValue() }));
  }
}
