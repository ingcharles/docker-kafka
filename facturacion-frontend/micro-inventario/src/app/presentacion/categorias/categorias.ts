import { Component, computed, effect, ElementRef, inject, type OnInit, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearFecha } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, obligatorio, Selector, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaCategorias } from '../../aplicacion/fachada-categorias/fachada-categorias';
import { describirRutaCategoria, listarPadresPosibles } from '../../dominio/categoria/categoria';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import type { FiltrosCategorias } from '../../dominio/categoria/interfaces/filtros-categorias';

const TODOS = '';
const SIN_PADRE = '';
const SI = 'si';
const NO = 'no';
const IDENTIFICADOR_FORMULARIO = '#frm-categorias-datos';

// Pantalla "Categorías": clasifican los ítems y se organizan como árbol (cada una puede colgar de otra).
@Component({
  selector: 'micro-inventario-categorias',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './categorias.html',
})
export class Categorias implements OnInit {
  protected readonly fachada = inject(FachadaCategorias);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly opcionesFiltroActiva: readonly OpcionSelector[] = [
    { valor: TODOS, texto: 'Todas' },
    { valor: SI, texto: 'Activas' },
    { valor: NO, texto: 'Inactivas' },
  ];
  protected readonly opcionesActiva: readonly OpcionSelector[] = [
    { valor: SI, texto: 'Activa' },
    { valor: NO, texto: 'Inactiva' },
  ];

  protected readonly filtros = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    activa: new FormControl(TODOS, { nonNullable: true }),
  });

  protected readonly editando = signal<Categoria | null>(null);
  protected readonly mostrandoFormulario = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoFormulario = effect(() => {
    if (this.mostrandoFormulario()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    categoriaPadreId: new FormControl(SIN_PADRE, { nonNullable: true }),
    descripcion: new FormControl('', { nonNullable: true }),
    activa: new FormControl(SI, { nonNullable: true }),
  });

  /** Sin ella misma ni sus descendientes (formarían un ciclo): la API lo rechaza igual. */
  protected readonly opcionesPadre = computed<readonly OpcionSelector[]>(() => [
    { valor: SIN_PADRE, texto: 'Sin categoría padre' },
    ...listarPadresPosibles(this.fachada.todas(), this.editando()?.id ?? null).map((categoria) => ({
      valor: categoria.id,
      texto: describirRutaCategoria(categoria, this.fachada.porId()),
    })),
  ]);

  protected readonly columnas: readonly ColumnaTabla<Categoria>[] = [
    { titulo: 'Nombre', valor: (c) => c.nombre, campoOrden: 'nombre' },
    { titulo: 'Categoría padre', valor: (c) => this.describirPadre(c) },
    { titulo: 'Descripción', valor: (c) => c.descripcion ?? '' },
    { titulo: 'Estado', valor: (c) => (c.activa ? 'Activa' : 'Inactiva') },
    { titulo: 'Creada', valor: (c) => formatearFecha(c.creadoEn), campoOrden: 'creadoEn' },
  ];

  protected readonly acciones = computed<readonly AccionTabla<Categoria>[]>(() =>
    this.fachada.puedeEscribir() ? [{ etiqueta: 'Editar la categoría', icono: 'editar', ejecutar: (c) => this.editar(c) }] : [],
  );

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
  }

  protected filtrar(): void {
    const { q, activa } = this.filtros.getRawValue();
    const filtros: FiltrosCategorias = {
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(activa ? { activa: activa === SI } : {}),
    };
    void this.fachada.filtrar(filtros);
  }

  protected alternarFormulario(): void {
    this.editando.set(null);
    this.formulario.reset({ categoriaPadreId: SIN_PADRE, activa: SI });
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async guardar(): Promise<void> {
    const { nombre, categoriaPadreId, descripcion, activa } = this.formulario.getRawValue();
    const datos = { nombre, categoriaPadreId, descripcion, activa: activa === SI };
    const editando = this.editando();
    const guardado = editando ? await this.fachada.actualizar(editando.id, datos) : await this.fachada.crear(datos);
    if (guardado) {
      this.mostrandoFormulario.set(false);
      this.editando.set(null);
    }
  }

  private describirPadre(categoria: Categoria): string {
    const padre = categoria.categoriaPadreId === null ? undefined : this.fachada.porId().get(categoria.categoriaPadreId);
    return padre ? describirRutaCategoria(padre, this.fachada.porId()) : '';
  }

  private editar(categoria: Categoria): void {
    this.editando.set(categoria);
    this.formulario.setValue({
      nombre: categoria.nombre,
      categoriaPadreId: categoria.categoriaPadreId ?? SIN_PADRE,
      descripcion: categoria.descripcion ?? '',
      activa: categoria.activa ? SI : NO,
    });
    this.mostrandoFormulario.set(true);
    this.mostrarFormulario();
  }

  /** El formulario se abre arriba de la tabla: al editar una fila lejana se lleva la vista hasta él. */
  private mostrarFormulario(): void {
    setTimeout(() => this.elemento.nativeElement.querySelector(IDENTIFICADOR_FORMULARIO)?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  }
}
