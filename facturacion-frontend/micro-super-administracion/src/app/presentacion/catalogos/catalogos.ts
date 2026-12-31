import { Component, computed, effect, inject, input, type OnInit, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, type ValidatorFn } from '@angular/forms';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, obligatorio, Selector, ServicioConfirmacion, TablaPaginada, ValidarEnvio,
  type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaCatalogos } from '../../aplicacion/fachada-catalogos/fachada-catalogos';
import { COLUMNA_ACTIVO, OPCIONES_BOOLEANO, armarValoresIniciales, describirNombre, describirValor, esColumnaDeSeleccion, esColumnaNumerica, esColumnaObligatoria } from '../../dominio/catalogos/catalogos';
import type { ColumnaCatalogo } from '../../dominio/catalogos/interfaces/columna-catalogo';
import type { FilaCatalogo } from '../../dominio/catalogos/tipos/fila-catalogo';

/** Validadores de un campo según lo que dice la API de su columna: obligatoria y largo máximo de los textos. */
function armarValidadores(columna: ColumnaCatalogo): ValidatorFn[] {
  const validadores: ValidatorFn[] = [];
  if (esColumnaObligatoria(columna)) {
    validadores.push(obligatorio);
  }
  if (columna.tipo === 'TEXTO' && columna.maxLong > 0) {
    validadores.push(Validators.maxLength(columna.maxLong));
  }
  return validadores;
}

const TEXTO_NO_VIGENTE = ' · ya no está vigente';
const CONFIRMAR_BAJA = 'La fila deja de aceptarse al emitir en toda la plataforma. El histórico se conserva.';

// Pantalla de un catálogo del SRI (una opción del menú por catálogo): ver sus filas y registrar, cambiar o dar de baja una. Los campos del
// formulario salen de las columnas que describe la API; cambiarlos solo lo permite la API a un super administrador.
@Component({
  selector: 'micro-super-administracion-catalogos',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './catalogos.html',
})
export class Catalogos implements OnInit {
  protected readonly fachada = inject(FachadaCatalogos);
  private readonly confirmacion = inject(ServicioConfirmacion);

  /** El catálogo que abre la opción del menú (su ruta es el nombre del catálogo). */
  readonly catalogo = input.required<string>();
  protected readonly nombreCatalogo = computed(() => describirNombre(this.catalogo()));
  protected readonly opcionesBooleano: readonly OpcionSelector[] = OPCIONES_BOOLEANO;
  protected readonly esSeleccion = esColumnaDeSeleccion;

  protected readonly mostrandoFormulario = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoFormulario = effect(() => {
    if (this.mostrandoFormulario()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly editando = signal<FilaCatalogo | null>(null);
  protected readonly formulario = signal(new FormGroup<Record<string, FormControl<string>>>({}));
  /** Las columnas para las que el formulario ya tiene control: el HTML solo dibuja esas. */
  protected readonly columnasFormulario = signal<readonly ColumnaCatalogo[]>([]);

  protected readonly columnasTabla = computed<readonly ColumnaTabla<FilaCatalogo>[]>(() =>
    this.fachada.columnas().map((columna) => {
      const textos = new Map((this.fachada.opciones()[columna.nombre] ?? []).map((opcion) => [opcion.valor, opcion.texto]));
      return {
        titulo: describirNombre(columna.nombre),
        numerica: esColumnaNumerica(columna),
        valor: (fila: FilaCatalogo) => textos.get(String(fila[columna.nombre])) ?? describirValor(columna, fila[columna.nombre]),
      };
    }));
  protected readonly acciones = signal<readonly AccionTabla<FilaCatalogo>[]>([]);

  constructor() {
    // Cada opción del menú es un catálogo: al cambiar de opción se piden sus columnas y sus filas.
    effect(() => {
      const catalogo = this.catalogo();
      untracked(() => void this.fachada.elegir(catalogo));
    });
    // Si cambia el catálogo elegido, el formulario abierto ya no corresponde.
    effect(() => {
      this.fachada.columnas();
      this.cerrarFormulario();
    });
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos().then(() => {
      this.acciones.set(this.fachada.puedeEscribir()
        ? [
            { etiqueta: 'Editar la fila', icono: 'editar', ejecutar: (fila) => this.abrirEdicion(fila) },
            { etiqueta: 'Dar de baja la fila', icono: 'eliminar', visible: (fila) => fila[COLUMNA_ACTIVO] === true, ejecutar: (fila) => this.darDeBaja(fila) },
            { etiqueta: 'Reactivar la fila', icono: 'cambiar', visible: (fila) => fila[COLUMNA_ACTIVO] !== true, ejecutar: (fila) => void this.fachada.cambiarEstado(fila) },
          ]
        : []);
    });
  }

  protected abrirNuevo(): void {
    this.armarFormulario(null);
  }

  protected cerrarFormulario(): void {
    this.mostrandoFormulario.set(false);
    this.editando.set(null);
    this.columnasFormulario.set([]);
  }

  protected async guardar(): Promise<void> {
    const guardado = await this.fachada.guardar(this.formulario().getRawValue(), this.editando() !== null);
    if (guardado) {
      this.cerrarFormulario();
    }
  }

  protected describirColumna(columna: ColumnaCatalogo): string {
    return describirNombre(columna.nombre);
  }

  /** Las vigentes; si la fila que se edita tiene una que ya no lo está, se muestra para que no se pierda sin avisar. */
  protected obtenerOpciones(columna: ColumnaCatalogo): readonly OpcionSelector[] {
    const opciones = this.fachada.opciones()[columna.nombre] ?? [];
    const actual = String(this.editando()?.[columna.nombre] ?? '');
    return actual === '' || opciones.some((opcion) => opcion.valor === actual) ? opciones : [...opciones, { valor: actual, texto: `${actual}${TEXTO_NO_VIGENTE}` }];
  }

  private abrirEdicion(fila: FilaCatalogo): void {
    this.armarFormulario(fila);
  }

  private armarFormulario(fila: FilaCatalogo | null): void {
    const columnas = this.fachada.columnas();
    const valores = armarValoresIniciales(columnas, fila);
    const controles = Object.fromEntries(
      columnas.map((columna) => [
        columna.nombre,
        new FormControl(
          { value: valores[columna.nombre] ?? '', disabled: fila !== null && columna.clave },
          { nonNullable: true, validators: armarValidadores(columna) },
        ),
      ]),
    );
    this.formulario.set(new FormGroup(controles));
    this.columnasFormulario.set(columnas);
    this.editando.set(fila);
    this.mostrandoFormulario.set(true);
  }

  private darDeBaja(fila: FilaCatalogo): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_BAJA, etiquetaConfirmar: 'Dar de baja', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.cambiarEstado(fila);
      }
    });
  }
}
