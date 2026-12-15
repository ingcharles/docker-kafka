import { Component, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero, formatearFechaHora } from '@facturacion-frontend/comun';
import {
  Boton, CampoTexto, obligatorio, Selector, TablaPaginada, ValidarEnvio, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaKardex } from '../../aplicacion/fachada-kardex/fachada-kardex';
import type { Item } from '../../dominio/item/interfaces/item';
import { TIPOS_MOVIMIENTO, obtenerNombreMovimiento } from '../../dominio/kardex/kardex';
import type { MovimientoKardex } from '../../dominio/kardex/interfaces/movimiento-kardex';
import type { TipoMovimiento } from '../../dominio/kardex/tipos/tipo-movimiento';
import type { Formulario } from './tipos/formulario';

const TODOS = '';
const SUMA = 'suma';
const RESTA = 'resta';

// Kárdex de un producto: movimientos (costo promedio ponderado) y registro de entradas y ajustes.
@Component({
  selector: 'micro-inventario-kardex',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './kardex.html',
})
export class Kardex {
  protected readonly fachada = inject(FachadaKardex);
  readonly item = input.required<Item>();
  /** Se registró un movimiento: las existencias del ítem cambiaron. */
  readonly movido = output<void>();

  protected readonly formularioAbierto = signal<Formulario>(null);
  protected readonly opcionesTipo: readonly OpcionSelector[] = [
    { valor: TODOS, texto: 'Todos' },
    ...TIPOS_MOVIMIENTO.map((tipo) => ({ valor: tipo, texto: obtenerNombreMovimiento(tipo) })),
  ];
  protected readonly opcionesSentido: readonly OpcionSelector[] = [
    { valor: SUMA, texto: 'Suma (sobrante en el conteo)' },
    { valor: RESTA, texto: 'Resta (faltante, merma, daño)' },
  ];

  protected readonly filtros = new FormGroup({
    tipoMovimiento: new FormControl(TODOS, { nonNullable: true }),
    desde: new FormControl('', { nonNullable: true }),
    hasta: new FormControl('', { nonNullable: true }),
  });
  protected readonly entrada = new FormGroup({
    cantidad: new FormControl<number | null>(null, [obligatorio]),
    costoUnitario: new FormControl<number | null>(null, [obligatorio]),
    referenciaDocumento: new FormControl('', { nonNullable: true }),
    motivo: new FormControl('', { nonNullable: true }),
  });
  protected readonly ajuste = new FormGroup({
    cantidad: new FormControl<number | null>(null, [obligatorio]),
    sentido: new FormControl(RESTA, { nonNullable: true, validators: [obligatorio] }),
    motivo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
  });

  protected readonly columnas: readonly ColumnaTabla<MovimientoKardex>[] = [
    { titulo: 'Fecha', valor: (m) => formatearFechaHora(m.creadoEn), campoOrden: 'creadoEn' },
    { titulo: 'Movimiento', valor: (m) => obtenerNombreMovimiento(m.tipoMovimiento) },
    { titulo: 'Cantidad', valor: (m) => m.cantidad, campoOrden: 'cantidad' },
    { titulo: 'Costo unitario', valor: (m) => formatearDinero(m.costoUnitario) },
    { titulo: 'Saldo', valor: (m) => m.cantidadSaldo },
    { titulo: 'Costo promedio', valor: (m) => formatearDinero(m.costoPromedioSaldo) },
    { titulo: 'Valor del saldo', valor: (m) => formatearDinero(m.valorSaldo) },
    { titulo: 'Documento o motivo', valor: (m) => m.referenciaDocumento ?? m.motivo ?? '' },
  ];

  protected filtrar(): void {
    const { tipoMovimiento, desde, hasta } = this.filtros.getRawValue();
    void this.fachada.filtrar({
      ...(tipoMovimiento ? { tipoMovimiento: tipoMovimiento as TipoMovimiento } : {}),
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
    });
  }

  protected abrir(formulario: Formulario): void {
    this.entrada.reset({ referenciaDocumento: '', motivo: '' });
    this.ajuste.reset({ sentido: RESTA, motivo: '' });
    this.formularioAbierto.update((actual) => (actual === formulario ? null : formulario));
  }

  protected async registrarEntrada(): Promise<void> {
    if (await this.fachada.registrarEntrada(this.entrada.getRawValue())) {
      this.formularioAbierto.set(null);
      this.movido.emit();
    }
  }

  protected async registrarAjuste(): Promise<void> {
    const { cantidad, sentido, motivo } = this.ajuste.getRawValue();
    if (await this.fachada.registrarAjuste({ cantidad, positivo: sentido === SUMA, motivo })) {
      this.formularioAbierto.set(null);
      this.movido.emit();
    }
  }
}
