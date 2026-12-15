import { Component, type OnInit, computed, effect, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators, type ValidatorFn } from '@angular/forms';
import {
  Boton, CampoTexto, obligatorio, Selector, ServicioConfirmacion, TablaPaginada, ValidarEnvio,
  type AccionTabla, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaCatalogos } from '../../aplicacion/fachada-catalogos/fachada-catalogos';
import { COLUMNA_ACTIVO, OPCIONES_BOOLEANO, armarValoresIniciales, describirNombre, describirValor, esColumnaObligatoria } from '../../dominio/catalogos/catalogos';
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

const CONFIRMAR_BAJA = 'La fila deja de aceptarse al emitir en toda la plataforma. El histórico se conserva.';

// Pantalla contenedora: elegir un catálogo del SRI, ver sus filas y registrar, cambiar o dar de baja una. Los campos del
// formulario salen de las columnas que describe la API; cambiarlos solo lo permite la API a un super administrador.
@Component({
  selector: 'micro-super-administracion-catalogos',
  imports: [Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './catalogos.html',
})
export class Catalogos implements OnInit {
  protected readonly fachada = inject(FachadaCatalogos);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly eleccion = new FormControl('', { nonNullable: true });
  protected readonly opcionesCatalogo = computed<readonly OpcionSelector[]>(() =>
    this.fachada.catalogos().map((nombre) => ({ valor: nombre, texto: describirNombre(nombre) })));
  protected readonly opcionesBooleano: readonly OpcionSelector[] = OPCIONES_BOOLEANO;

  protected readonly mostrandoFormulario = signal(false);
  protected readonly editando = signal<FilaCatalogo | null>(null);
  protected readonly formulario = signal(new FormGroup<Record<string, FormControl<string>>>({}));

  protected readonly columnasTabla = computed<readonly ColumnaTabla<FilaCatalogo>[]>(() =>
    this.fachada.columnas().map((columna) => ({
      titulo: describirNombre(columna.nombre),
      valor: (fila: FilaCatalogo) => describirValor(columna, fila[columna.nombre]),
    })));
  protected readonly acciones = signal<readonly AccionTabla<FilaCatalogo>[]>([]);

  constructor() {
    // Si cambia el catálogo elegido, el formulario abierto ya no corresponde.
    effect(() => {
      this.fachada.columnas();
      this.cerrarFormulario();
    });
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarCatalogos();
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

  protected elegir(): void {
    void this.fachada.elegir(this.eleccion.value);
  }

  protected abrirNuevo(): void {
    this.armarFormulario(null);
  }

  protected cerrarFormulario(): void {
    this.mostrandoFormulario.set(false);
    this.editando.set(null);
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
