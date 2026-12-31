import { Component, computed, effect, inject, type OnInit, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, ICONOS, obligatorio, Selector, ServicioConfirmacion, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaMenu } from '../../aplicacion/fachada-menu/fachada-menu';
import type { ModuloMenu } from '../../dominio/plataforma/interfaces/modulo-menu';
import type { OpcionMenu } from '../../dominio/plataforma/interfaces/opcion-menu';

const SIN_ICONO = '—';
const ORDEN_INICIAL = 10;
const CONFIRMAR_BORRAR_MODULO =
  'Se borra el módulo con sus permisos y lo que los roles y los usuarios tenían de ellos. Esto aplica a toda la plataforma.';
const CONFIRMAR_BORRAR_OPCION = 'La opción deja de aparecer en el menú de toda la plataforma.';
const CARPETA = 'Carpeta';
const PANTALLA = 'Pantalla';

// Pantalla contenedora: módulos del menú y el árbol de carpetas y pantallas (con el icono de cada una); "Ver pantallas" deja en la
// lista solo las de un módulo. Cambiarlos solo lo permite la API a un super administrador.
@Component({
  selector: 'micro-super-administracion-menu',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './menu.html',
})
export class Menu implements OnInit {
  protected readonly fachada = inject(FachadaMenu);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly opcionesIcono: readonly OpcionSelector[] = Object.keys(ICONOS).map((nombre) => ({ valor: nombre, texto: nombre }));
  protected readonly texto = new FormControl('', { nonNullable: true });

  protected readonly editandoModulo = signal<ModuloMenu | null>(null);
  protected readonly mostrandoModulo = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoModulo = effect(() => {
    if (this.mostrandoModulo()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly modulo = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    etiqueta: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    orden: new FormControl<number | null>(ORDEN_INICIAL, [obligatorio]),
    icono: new FormControl('', { nonNullable: true }),
  });

  protected readonly editandoOpcion = signal<OpcionMenu | null>(null);
  protected readonly mostrandoOpcion = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoOpcion = effect(() => {
    if (this.mostrandoOpcion()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly opcion = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    padre: new FormControl('', { nonNullable: true }),
    etiqueta: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    orden: new FormControl<number | null>(ORDEN_INICIAL, [obligatorio]),
    icono: new FormControl('', { nonNullable: true }),
    modulo: new FormControl('', { nonNullable: true }),
    ruta: new FormControl('', { nonNullable: true }),
    permiso: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnasModulos: readonly ColumnaTabla<ModuloMenu>[] = [
    { titulo: 'Módulo', valor: (modulo) => modulo.codigo, campoOrden: 'codigo' },
    { titulo: 'Texto del menú', valor: (modulo) => modulo.etiqueta, campoOrden: 'etiqueta' },
    { titulo: 'Orden', numerica: true, valor: (modulo) => modulo.orden, campoOrden: 'orden' },
    { titulo: 'Icono', valor: (modulo) => modulo.icono ?? SIN_ICONO },
    { titulo: 'Pantallas', numerica: true, valor: (modulo) => modulo.opciones, campoOrden: 'opciones' },
  ];

  protected readonly columnasOpciones: readonly ColumnaTabla<OpcionMenu>[] = [
    { titulo: 'Código', valor: (opcion) => opcion.codigo, campoOrden: 'codigo' },
    { titulo: 'Carpeta', valor: (opcion) => opcion.padre ?? SIN_ICONO },
    { titulo: 'Tipo', valor: (opcion) => (opcion.modulo ? PANTALLA : CARPETA) },
    { titulo: 'Texto del menú', valor: (opcion) => opcion.etiqueta, campoOrden: 'etiqueta' },
    { titulo: 'Orden', numerica: true, valor: (opcion) => opcion.orden, campoOrden: 'orden' },
    { titulo: 'Módulo y ruta', valor: (opcion) => (opcion.modulo ? `${opcion.modulo}/${opcion.ruta}` : SIN_ICONO), campoOrden: 'ruta' },
    { titulo: 'Permiso', valor: (opcion) => opcion.permiso ?? SIN_ICONO, campoOrden: 'permiso' },
    { titulo: 'Icono', valor: (opcion) => opcion.icono ?? SIN_ICONO },
    { titulo: 'Contiene', numerica: true, valor: (opcion) => opcion.hijos, campoOrden: 'hijos' },
  ];

  protected readonly accionesModulos = computed<readonly AccionTabla<ModuloMenu>[]>(() => [
    { etiqueta: 'Ver pantallas', icono: 'ver', ejecutar: (modulo) => void this.fachada.elegirModulo(modulo) },
    ...(this.fachada.puedeEscribir()
      ? [
          { etiqueta: 'Editar el módulo', icono: 'editar' as const, ejecutar: (modulo: ModuloMenu) => this.editarModulo(modulo) },
          { etiqueta: 'Borrar el módulo', icono: 'eliminar' as const, ejecutar: (modulo: ModuloMenu) => this.borrarModulo(modulo) },
        ]
      : []),
  ]);

  protected readonly accionesOpciones = computed<readonly AccionTabla<OpcionMenu>[]>(() =>
    this.fachada.puedeEscribir()
      ? [
          { etiqueta: 'Editar la opción', icono: 'editar', ejecutar: (opcion) => this.editarOpcion(opcion) },
          { etiqueta: 'Quitar la opción', icono: 'eliminar', ejecutar: (opcion) => this.borrarOpcion(opcion) },
        ]
      : [],
  );

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.modulos.cargar();
    void this.fachada.opciones.cargar();
  }

  protected buscar(): void {
    const texto = this.texto.value.trim();
    void this.fachada.modulos.aplicarFiltros(texto ? { q: texto } : {});
  }

  protected alternarModulo(): void {
    this.editandoModulo.set(null);
    this.modulo.reset({ orden: ORDEN_INICIAL });
    this.modulo.controls.codigo.enable();
    this.mostrandoModulo.update((visible) => !visible);
  }

  protected async guardarModulo(): Promise<void> {
    const { codigo, etiqueta, orden, icono } = this.modulo.getRawValue();
    const datos = { etiqueta, orden: orden ?? Number.NaN, icono };
    const editando = this.editandoModulo();
    const guardado = editando
      ? await this.fachada.cambiarModulo(editando.codigo, datos)
      : await this.fachada.crearModulo({ codigo, ...datos });
    if (guardado) {
      this.mostrandoModulo.set(false);
      this.editandoModulo.set(null);
    }
  }

  protected alternarOpcion(): void {
    this.editandoOpcion.set(null);
    this.opcion.reset({ orden: ORDEN_INICIAL });
    this.opcion.controls.codigo.enable();
    this.mostrandoOpcion.update((visible) => !visible);
  }

  protected async guardarOpcion(): Promise<void> {
    const { codigo, orden, ...resto } = this.opcion.getRawValue();
    const datos = { ...resto, orden: orden ?? Number.NaN };
    const editando = this.editandoOpcion();
    const guardada = editando ? await this.fachada.cambiarOpcion(editando.codigo, datos) : await this.fachada.crearOpcion({ codigo, ...datos });
    if (guardada) {
      this.mostrandoOpcion.set(false);
      this.editandoOpcion.set(null);
    }
  }

  protected quitarFiltroModulo(): void {
    void this.fachada.cerrarModulo();
  }

  private editarModulo(modulo: ModuloMenu): void {
    this.editandoModulo.set(modulo);
    this.modulo.setValue({ codigo: modulo.codigo, etiqueta: modulo.etiqueta, orden: modulo.orden, icono: modulo.icono ?? '' });
    this.modulo.controls.codigo.disable();
    this.mostrandoModulo.set(true);
  }

  private editarOpcion(opcion: OpcionMenu): void {
    this.editandoOpcion.set(opcion);
    this.opcion.setValue({
      codigo: opcion.codigo, padre: opcion.padre ?? '', etiqueta: opcion.etiqueta, orden: opcion.orden, icono: opcion.icono ?? '',
      modulo: opcion.modulo ?? '', ruta: opcion.ruta ?? '', permiso: opcion.permiso ?? '',
    });
    this.opcion.controls.codigo.disable();
    this.mostrandoOpcion.set(true);
  }

  private borrarModulo(modulo: ModuloMenu): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_BORRAR_MODULO, etiquetaConfirmar: 'Borrar módulo', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.borrarModulo(modulo);
      }
    });
  }

  private borrarOpcion(opcion: OpcionMenu): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_BORRAR_OPCION, etiquetaConfirmar: 'Quitar pantalla', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.borrarOpcion(opcion);
      }
    });
  }
}
