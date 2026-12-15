import { Component, type OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearFecha } from '@facturacion-frontend/comun';
import {
  Boton, CampoTexto, obligatorio, Selector, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaCategorias } from '../../aplicacion/fachada-categorias/fachada-categorias';
import { TIPOS_CATEGORIA, obtenerNombreTipoCategoria } from '../../dominio/categoria/categoria';
import type { Categoria } from '../../dominio/categoria/interfaces/categoria';
import type { FiltrosCategorias } from '../../dominio/categoria/interfaces/filtros-categorias';
import type { TipoCategoria } from '../../dominio/categoria/tipos/tipo-categoria';

const TODOS = '';
const SI = 'si';
const NO = 'no';

// Pantalla "Categorías": agrupan los ítems (solo productos, solo servicios o ambos).
@Component({
  selector: 'micro-inventario-categorias',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './categorias.html',
})
export class Categorias implements OnInit {
  protected readonly fachada = inject(FachadaCategorias);

  protected readonly opcionesTipo: readonly OpcionSelector[] = TIPOS_CATEGORIA.map((tipo) => ({ valor: tipo, texto: obtenerNombreTipoCategoria(tipo) }));
  protected readonly opcionesFiltroTipo: readonly OpcionSelector[] = [{ valor: TODOS, texto: 'Todos' }, ...this.opcionesTipo];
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
    tipo: new FormControl(TODOS, { nonNullable: true }),
    activa: new FormControl(TODOS, { nonNullable: true }),
  });

  protected readonly editando = signal<Categoria | null>(null);
  protected readonly mostrandoFormulario = signal(false);
  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    tipo: new FormControl<string>('AMBOS', { nonNullable: true, validators: [obligatorio] }),
    descripcion: new FormControl('', { nonNullable: true }),
    activa: new FormControl(SI, { nonNullable: true }),
  });

  protected readonly columnas: readonly ColumnaTabla<Categoria>[] = [
    { titulo: 'Nombre', valor: (c) => c.nombre, campoOrden: 'nombre' },
    { titulo: 'Para', valor: (c) => obtenerNombreTipoCategoria(c.tipo) },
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
    const { q, tipo, activa } = this.filtros.getRawValue();
    const filtros: FiltrosCategorias = {
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(tipo ? { tipo: tipo as TipoCategoria } : {}),
      ...(activa ? { activa: activa === SI } : {}),
    };
    void this.fachada.filtrar(filtros);
  }

  protected alternarFormulario(): void {
    this.editando.set(null);
    this.formulario.reset({ tipo: 'AMBOS', activa: SI });
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async guardar(): Promise<void> {
    const { nombre, tipo, descripcion, activa } = this.formulario.getRawValue();
    const datos = { nombre, tipo: tipo as TipoCategoria, descripcion, activa: activa === SI };
    const editando = this.editando();
    const guardado = editando ? await this.fachada.actualizar(editando.id, datos) : await this.fachada.crear(datos);
    if (guardado) {
      this.mostrandoFormulario.set(false);
      this.editando.set(null);
    }
  }

  private editar(categoria: Categoria): void {
    this.editando.set(categoria);
    this.formulario.setValue({
      nombre: categoria.nombre,
      tipo: categoria.tipo,
      descripcion: categoria.descripcion ?? '',
      activa: categoria.activa ? SI : NO,
    });
    this.mostrandoFormulario.set(true);
  }
}
