import { Component, computed, effect, inject, type OnInit, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearFecha } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, obligatorio, Selector, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaBodegas } from '../../aplicacion/fachada-bodegas/fachada-bodegas';
import type { Bodega } from '../../dominio/bodega/interfaces/bodega';
import type { FiltrosBodegas } from '../../dominio/bodega/interfaces/filtros-bodegas';

const TODAS = '';
const SI = 'si';
const NO = 'no';

// Pantalla "Bodegas": los lugares donde se guarda la existencia de los productos; la principal es la de por defecto.
@Component({
  selector: 'micro-inventario-bodegas',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './bodegas.html',
})
export class Bodegas implements OnInit {
  protected readonly fachada = inject(FachadaBodegas);

  protected readonly opcionesFiltroActiva: readonly OpcionSelector[] = [
    { valor: TODAS, texto: 'Todas' },
    { valor: SI, texto: 'Activas' },
    { valor: NO, texto: 'Inactivas' },
  ];
  protected readonly opcionesActiva: readonly OpcionSelector[] = [
    { valor: SI, texto: 'Activa' },
    { valor: NO, texto: 'Inactiva' },
  ];
  protected readonly opcionesPrincipal: readonly OpcionSelector[] = [
    { valor: NO, texto: 'No' },
    { valor: SI, texto: 'Sí, será la principal' },
  ];

  protected readonly filtros = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    activa: new FormControl(TODAS, { nonNullable: true }),
  });

  protected readonly editando = signal<Bodega | null>(null);
  protected readonly mostrandoFormulario = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoFormulario = effect(() => {
    if (this.mostrandoFormulario()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly formulario = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    direccion: new FormControl('', { nonNullable: true }),
    activa: new FormControl(SI, { nonNullable: true }),
    principal: new FormControl(NO, { nonNullable: true }),
  });

  protected readonly columnas: readonly ColumnaTabla<Bodega>[] = [
    { titulo: 'Código', valor: (b) => b.codigo, campoOrden: 'codigo' },
    { titulo: 'Nombre', valor: (b) => b.nombre, campoOrden: 'nombre' },
    { titulo: 'Dirección', valor: (b) => b.direccion ?? '' },
    { titulo: 'Principal', valor: (b) => (b.esPrincipal ? 'Sí' : '') },
    { titulo: 'Estado', valor: (b) => (b.activa ? 'Activa' : 'Inactiva') },
    { titulo: 'Creada', valor: (b) => formatearFecha(b.creadoEn), campoOrden: 'creadoEn' },
  ];

  protected readonly acciones = computed<readonly AccionTabla<Bodega>[]>(() =>
    this.fachada.puedeEscribir() ? [{ etiqueta: 'Editar la bodega', icono: 'editar', ejecutar: (b) => this.editar(b) }] : [],
  );

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
  }

  protected filtrar(): void {
    const { q, activa } = this.filtros.getRawValue();
    const filtros: FiltrosBodegas = {
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(activa ? { activa: activa === SI } : {}),
    };
    void this.fachada.filtrar(filtros);
  }

  protected alternarFormulario(): void {
    this.editando.set(null);
    this.formulario.reset({ activa: SI, principal: NO });
    this.formulario.controls.codigo.enable();
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async guardar(): Promise<void> {
    const { codigo, nombre, direccion, activa, principal } = this.formulario.getRawValue();
    const editando = this.editando();
    const datos = {
      codigo,
      nombre,
      direccion,
      activa: activa === SI,
      // La principal sigue siéndolo hasta que otra bodega ocupe su lugar: la API no la deja sin principal.
      esPrincipal: principal === SI || (editando?.esPrincipal ?? false),
    };
    const guardado = editando ? await this.fachada.actualizar(editando.id, datos) : await this.fachada.crear(datos);
    if (guardado) {
      this.mostrandoFormulario.set(false);
      this.editando.set(null);
    }
  }

  private editar(bodega: Bodega): void {
    this.editando.set(bodega);
    this.formulario.setValue({
      codigo: bodega.codigo,
      nombre: bodega.nombre,
      direccion: bodega.direccion ?? '',
      activa: bodega.activa ? SI : NO,
      principal: NO,
    });
    this.formulario.controls.codigo.disable();
    this.mostrandoFormulario.set(true);
  }
}
