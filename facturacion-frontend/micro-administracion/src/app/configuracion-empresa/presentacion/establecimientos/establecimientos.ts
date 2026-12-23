import { Component, computed, effect, inject, type OnInit, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  DialogoFormulario, Boton, CampoTexto, conFormato, obligatorio, Selector, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaEstablecimientos } from '../../aplicacion/fachada-establecimientos/fachada-establecimientos';
import { ERROR_CODIGO, TIPOS_ESTABLECIMIENTO, TRES_DIGITOS } from '../../dominio/establecimiento/establecimiento';
import type { Establecimiento } from '../../dominio/establecimiento/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/establecimiento/interfaces/punto-emision';
import type { TipoEstablecimiento } from '../../dominio/establecimiento/tipos/tipo-establecimiento';

const ACTIVO = 'si';
const INACTIVO = 'no';

// Pantalla "Establecimientos": los de la empresa y, al elegir uno, sus puntos de emisión. El código no se cambia una vez creado.
@Component({
  selector: 'micro-configuracion-empresa-establecimientos',
  imports: [DialogoFormulario, Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './establecimientos.html',
})
export class Establecimientos implements OnInit {
  protected readonly fachada = inject(FachadaEstablecimientos);

  protected readonly opcionesTipo: readonly OpcionSelector[] = TIPOS_ESTABLECIMIENTO.map((valor) => ({
    valor,
    texto: valor === 'MATRIZ' ? 'Matriz' : 'Sucursal',
  }));
  protected readonly opcionesActivo: readonly OpcionSelector[] = [
    { valor: ACTIVO, texto: 'Activo' },
    { valor: INACTIVO, texto: 'Inactivo' },
  ];

  protected readonly editandoEstablecimiento = signal<Establecimiento | null>(null);
  protected readonly mostrandoEstablecimiento = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoEstablecimiento = effect(() => {
    if (this.mostrandoEstablecimiento()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly establecimiento = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(TRES_DIGITOS, ERROR_CODIGO)] }),
    direccion: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    tipo: new FormControl<string>('SUCURSAL', { nonNullable: true, validators: [obligatorio] }),
    activo: new FormControl(ACTIVO, { nonNullable: true }),
  });

  protected readonly editandoPunto = signal<PuntoEmision | null>(null);
  protected readonly mostrandoPunto = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoPunto = effect(() => {
    if (this.mostrandoPunto()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly punto = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(TRES_DIGITOS, ERROR_CODIGO)] }),
    descripcion: new FormControl('', { nonNullable: true }),
    activo: new FormControl(ACTIVO, { nonNullable: true }),
  });

  protected readonly columnasEstablecimientos: readonly ColumnaTabla<Establecimiento>[] = [
    { titulo: 'Código', valor: (e) => e.codigo, campoOrden: 'codigo' },
    { titulo: 'Dirección', valor: (e) => e.direccion, campoOrden: 'direccion' },
    { titulo: 'Tipo', valor: (e) => (e.tipo === 'MATRIZ' ? 'Matriz' : 'Sucursal'), campoOrden: 'tipo' },
    { titulo: 'Estado', valor: (e) => (e.activo ? 'Activo' : 'Inactivo'), campoOrden: 'activo' },
  ];

  protected readonly columnasPuntos: readonly ColumnaTabla<PuntoEmision>[] = [
    { titulo: 'Código', valor: (p) => p.codigo, campoOrden: 'codigo' },
    { titulo: 'Descripción', valor: (p) => p.descripcion ?? '', campoOrden: 'descripcion' },
    { titulo: 'Estado', valor: (p) => (p.activo ? 'Activo' : 'Inactivo'), campoOrden: 'activo' },
  ];

  protected readonly accionesEstablecimientos = computed<readonly AccionTabla<Establecimiento>[]>(() => [
    { etiqueta: 'Ver puntos de emisión', icono: 'ver', ejecutar: (e) => void this.fachada.elegirEstablecimiento(e) },
    ...(this.fachada.puedeEscribir()
      ? [{ etiqueta: 'Editar el establecimiento', icono: 'editar' as const, ejecutar: (e: Establecimiento) => this.editarEstablecimiento(e) }]
      : []),
  ]);

  protected readonly accionesPuntos = computed<readonly AccionTabla<PuntoEmision>[]>(() =>
    this.fachada.puedeEscribir()
      ? [{ etiqueta: 'Editar el punto de emisión', icono: 'editar', ejecutar: (p) => this.editarPunto(p) }]
      : [],
  );

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
  }

  protected alternarEstablecimiento(): void {
    this.editandoEstablecimiento.set(null);
    this.establecimiento.reset({ tipo: 'SUCURSAL', activo: ACTIVO });
    this.establecimiento.controls.codigo.enable();
    this.mostrandoEstablecimiento.update((visible) => !visible);
  }

  protected async guardarEstablecimiento(): Promise<void> {
    const { codigo, direccion, tipo, activo } = this.establecimiento.getRawValue();
    const datos = { codigo: codigo.trim(), direccion: direccion.trim(), tipo: tipo as TipoEstablecimiento, activo: activo === ACTIVO };
    const editando = this.editandoEstablecimiento();
    const guardado = editando ? await this.fachada.cambiarEstablecimiento(editando.id, datos) : await this.fachada.crearEstablecimiento(datos);
    if (guardado) {
      this.mostrandoEstablecimiento.set(false);
      this.editandoEstablecimiento.set(null);
    }
  }

  protected alternarPunto(): void {
    this.editandoPunto.set(null);
    this.punto.reset({ activo: ACTIVO });
    this.punto.controls.codigo.enable();
    this.mostrandoPunto.update((visible) => !visible);
  }

  protected async guardarPunto(): Promise<void> {
    const { codigo, descripcion, activo } = this.punto.getRawValue();
    const datos = { codigo: codigo.trim(), descripcion: descripcion.trim(), activo: activo === ACTIVO };
    const editando = this.editandoPunto();
    const guardado = editando ? await this.fachada.cambiarPunto(editando.id, datos) : await this.fachada.crearPunto(datos);
    if (guardado) {
      this.mostrandoPunto.set(false);
      this.editandoPunto.set(null);
    }
  }

  protected cerrarPuntos(): void {
    this.mostrandoPunto.set(false);
    this.fachada.cerrarEstablecimiento();
  }

  private editarEstablecimiento(e: Establecimiento): void {
    this.editandoEstablecimiento.set(e);
    this.establecimiento.setValue({ codigo: e.codigo, direccion: e.direccion, tipo: e.tipo, activo: e.activo ? ACTIVO : INACTIVO });
    this.establecimiento.controls.codigo.disable();
    this.mostrandoEstablecimiento.set(true);
  }

  private editarPunto(p: PuntoEmision): void {
    this.editandoPunto.set(p);
    this.punto.setValue({ codigo: p.codigo, descripcion: p.descripcion ?? '', activo: p.activo ? ACTIVO : INACTIVO });
    this.punto.controls.codigo.disable();
    this.mostrandoPunto.set(true);
  }
}
