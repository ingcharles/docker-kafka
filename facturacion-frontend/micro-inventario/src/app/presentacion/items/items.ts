import { Component, computed, effect, ElementRef, inject, type OnInit, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { buscarPredeterminado, formatearDinero } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, obligatorio, Selector, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaItems } from '../../aplicacion/fachada-items/fachada-items';
import { FachadaKardex } from '../../aplicacion/fachada-kardex/fachada-kardex';
import { SIN_BODEGA, describirBodega, obtenerIdBodegaPrincipal } from '../../dominio/bodega/bodega';
import { describirRutaCategoria } from '../../dominio/categoria/categoria';
import { TIPO_ITEM, esProducto, tieneStockBajo } from '../../dominio/item/item';
import type { CambiosItem } from '../../dominio/item/interfaces/cambios-item';
import type { FiltrosItems } from '../../dominio/item/interfaces/filtros-items';
import type { Item } from '../../dominio/item/interfaces/item';
import type { TipoItem } from '../../dominio/item/tipos/tipo-item';
import { IMPUESTO_ICE, IMPUESTO_IRBPNR, IMPUESTO_IVA, describirCodigoIva, describirTarifa, filtrarPorImpuesto } from '../../dominio/tarifa/tarifa';
import { Kardex } from '../kardex/kardex';

const TODOS = '';
const SI = 'si';
const NO = 'no';
const IDENTIFICADOR_FORMULARIO = '#frm-items-datos';

// Pantalla "Ítems": listado con filtros, alta y edición, y el kárdex del producto elegido.
@Component({
  selector: 'micro-inventario-items',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, Kardex, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './items.html',
})
export class Items implements OnInit {
  protected readonly fachada = inject(FachadaItems);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly kardex = inject(FachadaKardex);

  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() => this.fachada.tiposItem.opciones());
  protected readonly opcionesFiltroTipo = computed<readonly OpcionSelector[]>(() => [{ valor: TODOS, texto: 'Todos' }, ...this.opcionesTipo()]);
  protected readonly opcionesFiltroActivo: readonly OpcionSelector[] = [
    { valor: TODOS, texto: 'Todos' },
    { valor: SI, texto: 'Activos' },
    { valor: NO, texto: 'Inactivos' },
  ];
  protected readonly opcionesSiNo: readonly OpcionSelector[] = [
    { valor: NO, texto: 'No' },
    { valor: SI, texto: 'Sí' },
  ];
  protected readonly opcionesActivo: readonly OpcionSelector[] = [
    { valor: SI, texto: 'Activo' },
    { valor: NO, texto: 'Inactivo' },
  ];
  protected readonly opcionesIva = computed<readonly OpcionSelector[]>(() =>
    filtrarPorImpuesto(this.fachada.tarifas(), IMPUESTO_IVA).map((tarifa) => ({ valor: tarifa.codigoPorcentaje, texto: describirTarifa(tarifa) })),
  );
  protected readonly opcionesIce = computed<readonly OpcionSelector[]>(() => [
    { valor: '', texto: 'Sin ICE' },
    ...filtrarPorImpuesto(this.fachada.tarifas(), IMPUESTO_ICE).map((tarifa) => ({ valor: tarifa.codigoPorcentaje, texto: describirTarifa(tarifa) })),
  ]);
  protected readonly opcionesIrbpnr = computed<readonly OpcionSelector[]>(() => [
    { valor: '', texto: 'Sin IRBPNR' },
    ...filtrarPorImpuesto(this.fachada.tarifas(), IMPUESTO_IRBPNR).map((tarifa) => ({ valor: tarifa.codigoPorcentaje, texto: describirTarifa(tarifa) })),
  ]);

  protected readonly filtros = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    tipo: new FormControl(TODOS, { nonNullable: true }),
    activo: new FormControl(TODOS, { nonNullable: true }),
    stockBajo: new FormControl(NO, { nonNullable: true }),
  });

  protected readonly editando = signal<Item | null>(null);
  protected readonly mostrandoFormulario = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoFormulario = effect(() => {
    if (this.mostrandoFormulario()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly formulario = new FormGroup({
    tipo: new FormControl<string>(TIPO_ITEM.PRODUCTO, { nonNullable: true, validators: [obligatorio] }),
    codigoPrincipal: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    codigoAuxiliar: new FormControl('', { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    precioUnitario: new FormControl<number | null>(null, [obligatorio]),
    unidadMedida: new FormControl('', { nonNullable: true }),
    categoriaId: new FormControl('', { nonNullable: true }),
    codigoPorcentajeIva: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    codigoIce: new FormControl('', { nonNullable: true }),
    codigoIrbpnr: new FormControl('', { nonNullable: true }),
    stockMinimo: new FormControl<number | null>(null),
    bodegaId: new FormControl(SIN_BODEGA, { nonNullable: true }),
    cantidadInicial: new FormControl<number | null>(null),
    costoInicial: new FormControl<number | null>(null),
    activo: new FormControl(SI, { nonNullable: true }),
  });
  /** El tipo elegido en el formulario decide si se piden existencias iniciales; las categorías se ofrecen todas (solo clasifican). */
  private readonly tipoFormulario = signal<TipoItem>(TIPO_ITEM.PRODUCTO);
  protected readonly esProductoFormulario = computed(() => TIPO_ITEM.PRODUCTO === this.tipoFormulario());
  private readonly categoriasPorId = computed(() => new Map(this.fachada.categoriasActivas().map((categoria) => [categoria.id, categoria])));
  protected readonly opcionesCategoria = computed<readonly OpcionSelector[]>(() => [
    { valor: '', texto: 'Sin categoría' },
    ...this.fachada
      .categoriasActivas()
      .map((categoria) => ({ valor: categoria.id, texto: describirRutaCategoria(categoria, this.categoriasPorId()) })),
  ]);

  /** La unidad de un ítem anterior al catálogo (texto libre) se conserva como opción para no perderla al editarlo. */
  private readonly unidadPropia = signal('');
  protected readonly opcionesUnidad = computed<readonly OpcionSelector[]>(() => {
    const unidades = this.fachada.unidadesMedida.opciones();
    const propia = this.unidadPropia();
    return propia === '' || unidades.some((unidad) => unidad.valor === propia) ? unidades : [...unidades, { valor: propia, texto: propia }];
  });

  protected readonly opcionesBodega = computed<readonly OpcionSelector[]>(() =>
    this.fachada.bodegasActivas().map((bodega) => ({ valor: bodega.id, texto: describirBodega(bodega) })),
  );

  protected readonly columnas = computed<readonly ColumnaTabla<Item>[]>(() => {
    const tarifas = this.fachada.tarifas();
    return [
      { titulo: 'Código', valor: (item) => item.codigoPrincipal, campoOrden: 'codigoPrincipal' },
      { titulo: 'Descripción', valor: (item) => item.descripcion, campoOrden: 'descripcion' },
      { titulo: 'Tipo', valor: (item) => this.fachada.tiposItem.obtenerTexto(item.tipo) },
      { titulo: 'Precio', numerica: true, valor: (item) => formatearDinero(item.precioUnitario), campoOrden: 'precioUnitario' },
      { titulo: 'IVA', valor: (item) => describirCodigoIva(tarifas, item.codigoPorcentajeIva) },
      {
        titulo: 'Disponible', numerica: true,
        valor: (item) => (esProducto(item) ? `${item.cantidadDisponible}${tieneStockBajo(item) ? ' (stock bajo)' : ''}` : '—'),
        campoOrden: 'cantidadDisponible',
      },
      { titulo: 'Estado', valor: (item) => (item.activo ? 'Activo' : 'Inactivo') },
    ];
  });

  protected readonly acciones = computed<readonly AccionTabla<Item>[]>(() => [
    { etiqueta: 'Ver el kárdex', icono: 'inventario', visible: (item) => esProducto(item), ejecutar: (item) => void this.kardex.elegir(item) },
    ...(this.fachada.puedeEscribir()
      ? [{ etiqueta: 'Editar el ítem', icono: 'editar' as const, ejecutar: (item: Item) => this.editar(item) }]
      : []),
  ]);

  constructor() {
    this.formulario.controls.tipo.valueChanges.pipe(takeUntilDestroyed()).subscribe((tipo) => this.tipoFormulario.set(tipo as TipoItem));
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.kardex.cargarPermisos();
    void this.fachada.cargar();
  }

  protected filtrar(): void {
    const { q, tipo, activo, stockBajo } = this.filtros.getRawValue();
    const filtros: FiltrosItems = {
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(tipo ? { tipo: tipo as TipoItem } : {}),
      ...(activo ? { activo: activo === SI } : {}),
      ...(stockBajo === SI ? { stockBajo: true } : {}),
    };
    void this.fachada.filtrar(filtros);
  }

  protected alternarFormulario(): void {
    this.editando.set(null);
    this.unidadPropia.set('');
    const iva = buscarPredeterminado(filtrarPorImpuesto(this.fachada.tarifas(), IMPUESTO_IVA))?.codigoPorcentaje;
    this.formulario.reset({
      tipo: this.fachada.tiposItem.predeterminado() ?? TIPO_ITEM.PRODUCTO,
      activo: SI,
      unidadMedida: this.fachada.unidadesMedida.predeterminado() ?? '',
      codigoPorcentajeIva: iva ?? this.opcionesIva()[0]?.valor ?? '',
      bodegaId: obtenerIdBodegaPrincipal(this.fachada.bodegasActivas()),
    });
    this.formulario.controls.tipo.enable();
    this.formulario.controls.codigoPrincipal.enable();
    this.formulario.controls.codigoAuxiliar.enable();
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async guardar(): Promise<void> {
    const valor = this.formulario.getRawValue();
    const cambios: CambiosItem = {
      categoriaId: valor.categoriaId === '' ? null : valor.categoriaId,
      descripcion: valor.descripcion,
      precioUnitario: valor.precioUnitario,
      unidadMedida: valor.unidadMedida,
      stockMinimo: valor.stockMinimo,
      activo: valor.activo === SI,
      codigoPorcentajeIva: valor.codigoPorcentajeIva,
      codigoIce: valor.codigoIce,
      codigoIrbpnr: valor.codigoIrbpnr,
    };
    const editando = this.editando();
    const guardado = editando
      ? await this.fachada.actualizar(editando.id, cambios)
      : await this.fachada.crear({
          ...cambios,
          tipo: valor.tipo as TipoItem,
          codigoPrincipal: valor.codigoPrincipal,
          codigoAuxiliar: valor.codigoAuxiliar,
          bodegaId: valor.bodegaId,
          cantidadInicial: valor.cantidadInicial,
          costoInicial: valor.costoInicial,
        });
    if (guardado) {
      this.mostrandoFormulario.set(false);
      this.editando.set(null);
    }
  }

  /** Tras una entrada o un ajuste cambian las existencias: se vuelve a leer la página de ítems. */
  protected alMoverKardex(): void {
    void this.fachada.recargar();
  }

  private editar(item: Item): void {
    this.editando.set(item);
    this.unidadPropia.set(item.unidadMedida ?? '');
    this.formulario.setValue({
      tipo: item.tipo,
      codigoPrincipal: item.codigoPrincipal,
      codigoAuxiliar: item.codigoAuxiliar ?? '',
      descripcion: item.descripcion,
      precioUnitario: item.precioUnitario,
      unidadMedida: item.unidadMedida ?? '',
      categoriaId: item.categoriaId ?? '',
      codigoPorcentajeIva: item.codigoPorcentajeIva,
      codigoIce: item.codigoIce ?? '',
      codigoIrbpnr: item.codigoIrbpnr ?? '',
      stockMinimo: item.stockMinimo,
      bodegaId: SIN_BODEGA,
      cantidadInicial: null,
      costoInicial: null,
      activo: item.activo ? SI : NO,
    });
    this.formulario.controls.tipo.disable();
    this.formulario.controls.codigoPrincipal.disable();
    this.formulario.controls.codigoAuxiliar.disable();
    this.mostrandoFormulario.set(true);
    this.mostrarFormulario();
  }

  /** El formulario se abre arriba de la tabla: al editar una fila lejana se lleva la vista hasta él. */
  private mostrarFormulario(): void {
    setTimeout(() => this.elemento.nativeElement.querySelector(IDENTIFICADOR_FORMULARIO)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  }
}
