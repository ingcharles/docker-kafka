import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero, formatearFechaHora } from '@facturacion-frontend/comun';
import {
  Avisos,
  Boton, CampoTexto, obligatorio, Selector, TablaPaginada, ValidarEnvio, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { SIN_BODEGA, describirBodega, obtenerIdBodegaPrincipal } from '../../dominio/bodega/bodega';
import { FachadaKardex } from '../../aplicacion/fachada-kardex/fachada-kardex';
import type { Item } from '../../dominio/item/interfaces/item';
import { TIPO_MOVIMIENTO } from '../../dominio/kardex/kardex';
import type { MovimientoKardex } from '../../dominio/kardex/interfaces/movimiento-kardex';
import type { TipoMovimiento } from '../../dominio/kardex/tipos/tipo-movimiento';
import type { Formulario } from './tipos/formulario';

const TODOS = '';
const SUMA = TIPO_MOVIMIENTO.AJUSTE_POSITIVO;
const RESTA = TIPO_MOVIMIENTO.AJUSTE_NEGATIVO;

// Kárdex de un producto: lo que tiene en cada bodega, sus movimientos (costo promedio ponderado por bodega) y el registro de
// entradas, ajustes y traspasos entre bodegas.
@Component({
  selector: 'micro-inventario-kardex',
  imports: [Avisos, Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './kardex.html',
})
export class Kardex {
  protected readonly fachada = inject(FachadaKardex);
  readonly item = input.required<Item>();
  /** Se registró un movimiento: las existencias del ítem cambiaron. */
  readonly movido = output<void>();

  protected readonly formularioAbierto = signal<Formulario>(null);
  protected readonly opcionesBodegaFiltro = computed<readonly OpcionSelector[]>(() => [
    { valor: TODOS, texto: 'Todas' },
    ...this.fachada.bodegas().map((bodega) => ({ valor: bodega.id, texto: describirBodega(bodega) })),
  ]);
  /** Entradas y ajustes: las bodegas activas; la principal queda elegida al abrir el formulario. */
  protected readonly opcionesBodegaMovimiento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.bodegas().filter((bodega) => bodega.activa).map((bodega) => ({ valor: bodega.id, texto: describirBodega(bodega) })),
  );
  protected readonly opcionesBodegaTraspaso = computed<readonly OpcionSelector[]>(() =>
    this.fachada.bodegas().filter((bodega) => bodega.activa).map((bodega) => ({ valor: bodega.id, texto: describirBodega(bodega) })),
  );
  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() => [{ valor: TODOS, texto: 'Todos' }, ...this.fachada.tiposMovimiento.opciones()]);
  /** El sentido de un ajuste es uno de los dos tipos de movimiento de ajuste, con su nombre del catálogo. */
  protected readonly opcionesSentido = computed<readonly OpcionSelector[]>(() =>
    this.fachada.tiposMovimiento.opciones().filter((opcion) => opcion.valor === SUMA || opcion.valor === RESTA),
  );

  protected readonly filtros = new FormGroup({
    bodegaId: new FormControl(TODOS, { nonNullable: true }),
    tipoMovimiento: new FormControl(TODOS, { nonNullable: true }),
    desde: new FormControl('', { nonNullable: true }),
    hasta: new FormControl('', { nonNullable: true }),
  });
  protected readonly entrada = new FormGroup({
    bodegaId: new FormControl(SIN_BODEGA, { nonNullable: true }),
    cantidad: new FormControl<number | null>(null, [obligatorio]),
    costoUnitario: new FormControl<number | null>(null, [obligatorio]),
    referenciaDocumento: new FormControl('', { nonNullable: true }),
    motivo: new FormControl('', { nonNullable: true }),
  });
  protected readonly ajuste = new FormGroup({
    bodegaId: new FormControl(SIN_BODEGA, { nonNullable: true }),
    cantidad: new FormControl<number | null>(null, [obligatorio]),
    sentido: new FormControl<string>(RESTA, { nonNullable: true, validators: [obligatorio] }),
    motivo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
  });

  protected readonly traspaso = new FormGroup({
    bodegaOrigenId: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    bodegaDestinoId: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    cantidad: new FormControl<number | null>(null, [obligatorio]),
    motivo: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnas = computed<readonly ColumnaTabla<MovimientoKardex>[]>(() => {
    const nombres = new Map(this.fachada.bodegas().map((bodega) => [bodega.id, describirBodega(bodega)]));
    return [
      { titulo: 'Fecha', valor: (m) => formatearFechaHora(m.creadoEn), campoOrden: 'creadoEn' },
      { titulo: 'Bodega', valor: (m) => nombres.get(m.bodegaId) ?? '' },
      { titulo: 'Movimiento', valor: (m) => this.fachada.tiposMovimiento.obtenerTexto(m.tipoMovimiento) },
      { titulo: 'Cantidad', numerica: true, valor: (m) => m.cantidad, campoOrden: 'cantidad' },
      { titulo: 'Costo unitario', numerica: true, valor: (m) => formatearDinero(m.costoUnitario) },
      { titulo: 'Saldo', numerica: true, valor: (m) => m.cantidadSaldo },
      { titulo: 'Costo promedio', numerica: true, valor: (m) => formatearDinero(m.costoPromedioSaldo) },
      { titulo: 'Valor del saldo', numerica: true, valor: (m) => formatearDinero(m.valorSaldo) },
      { titulo: 'Documento o motivo', valor: (m) => m.referenciaDocumento ?? m.motivo ?? '' },
    ];
  });

  protected filtrar(): void {
    const { bodegaId, tipoMovimiento, desde, hasta } = this.filtros.getRawValue();
    void this.fachada.filtrar({
      ...(bodegaId ? { bodegaId } : {}),
      ...(tipoMovimiento ? { tipoMovimiento: tipoMovimiento as TipoMovimiento } : {}),
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
    });
  }

  protected abrir(formulario: Formulario): void {
    const bodegaPrincipal = obtenerIdBodegaPrincipal(this.fachada.bodegas());
    this.entrada.reset({ bodegaId: bodegaPrincipal, referenciaDocumento: '', motivo: '' });
    this.ajuste.reset({ bodegaId: bodegaPrincipal, sentido: RESTA, motivo: '' });
    this.traspaso.reset({ bodegaOrigenId: '', bodegaDestinoId: '', motivo: '' });
    this.formularioAbierto.update((actual) => (actual === formulario ? null : formulario));
  }

  protected async registrarEntrada(): Promise<void> {
    if (await this.fachada.registrarEntrada(this.entrada.getRawValue())) {
      this.formularioAbierto.set(null);
      this.movido.emit();
    }
  }

  protected async registrarAjuste(): Promise<void> {
    const { bodegaId, cantidad, sentido, motivo } = this.ajuste.getRawValue();
    if (await this.fachada.registrarAjuste({ bodegaId, cantidad, positivo: sentido === SUMA, motivo })) {
      this.formularioAbierto.set(null);
      this.movido.emit();
    }
  }

  protected async registrarTraspaso(): Promise<void> {
    if (await this.fachada.registrarTraspaso(this.traspaso.getRawValue())) {
      this.formularioAbierto.set(null);
      this.movido.emit();
    }
  }
}
