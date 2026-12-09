import { Component, type OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearFecha } from '@facturacion-frontend/comun';
import {
  Boton, CampoTexto, Selector, ServicioConfirmacion, TablaPaginada, type AccionTabla, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaClientes } from '../../aplicacion/fachada-clientes/fachada-clientes';
import {
  TIPOS_IDENTIFICACION_CLIENTE, convertirADatos, obtenerNombreTipoIdentificacion, type Cliente, type DatosCliente,
  type FiltrosClientes,
} from '../../dominio/cliente/cliente';

const TODOS = '';
const SI = 'si';
const NO = 'no';
const TIPO_INICIAL = TIPOS_IDENTIFICACION_CLIENTE[1];
const MIGA_EDITAR = 'Editar cliente';
const CONFIRMAR_DESACTIVAR = 'El cliente dejará de aparecer al emitir comprobantes. Sus comprobantes emitidos no cambian.';

// Pantalla "Clientes": compradores frecuentes de la empresa activa, para elegirlos al emitir.
@Component({
  selector: 'micro-clientes-clientes',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada],
  templateUrl: './clientes.html',
})
export class Clientes implements OnInit {
  protected readonly fachada = inject(FachadaClientes);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly opcionesTipo: readonly OpcionSelector[] = TIPOS_IDENTIFICACION_CLIENTE.map((tipo) => ({
    valor: tipo,
    texto: obtenerNombreTipoIdentificacion(tipo),
  }));
  protected readonly opcionesFiltroTipo: readonly OpcionSelector[] = [{ valor: TODOS, texto: 'Todos' }, ...this.opcionesTipo];
  protected readonly opcionesFiltroActivo: readonly OpcionSelector[] = [
    { valor: TODOS, texto: 'Todos' },
    { valor: SI, texto: 'Activos' },
    { valor: NO, texto: 'Inactivos' },
  ];

  protected readonly filtros = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    tipoIdentificacion: new FormControl(TODOS, { nonNullable: true }),
    activo: new FormControl(SI, { nonNullable: true }),
  });

  protected readonly editando = signal<Cliente | null>(null);
  protected readonly mostrandoFormulario = signal(false);
  protected readonly formulario = new FormGroup({
    tipoIdentificacion: new FormControl<string>(TIPO_INICIAL, { nonNullable: true }),
    identificacion: new FormControl('', { nonNullable: true }),
    razonSocial: new FormControl('', { nonNullable: true }),
    correo: new FormControl('', { nonNullable: true }),
    direccion: new FormControl('', { nonNullable: true }),
    telefono: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnas: readonly ColumnaTabla<Cliente>[] = [
    { titulo: 'Razón social', valor: (c) => c.razonSocial, campoOrden: 'razonSocial' },
    { titulo: 'Tipo', valor: (c) => obtenerNombreTipoIdentificacion(c.tipoIdentificacion) },
    { titulo: 'Identificación', valor: (c) => c.identificacion, campoOrden: 'identificacion' },
    { titulo: 'Correo', valor: (c) => c.correo ?? '' },
    { titulo: 'Teléfono', valor: (c) => c.telefono ?? '' },
    { titulo: 'Estado', valor: (c) => (c.activo ? 'Activo' : 'Inactivo') },
    { titulo: 'Creado', valor: (c) => formatearFecha(c.creadoEn), campoOrden: 'creadoEn' },
  ];

  protected readonly acciones = computed<readonly AccionTabla<Cliente>[]>(() =>
    this.fachada.puedeEscribir()
      ? [
          { etiqueta: 'Editar el cliente', icono: 'editar', ejecutar: (c) => this.editar(c) },
          { etiqueta: 'Activar o desactivar el cliente', icono: 'cambiar', ejecutar: (c) => this.alternarEstado(c) },
        ]
      : [],
  );

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.filtrar(this.armarFiltros());
  }

  protected filtrar(): void {
    void this.fachada.filtrar(this.armarFiltros());
  }

  protected alternarFormulario(): void {
    const visible = !this.mostrandoFormulario() || this.editando() !== null;
    this.editando.set(null);
    this.formulario.reset({ tipoIdentificacion: TIPO_INICIAL });
    this.formulario.controls.identificacion.enable();
    this.fachada.mostrarMigas(null);
    this.mostrandoFormulario.set(visible);
  }

  protected async guardar(): Promise<void> {
    const datos: DatosCliente = this.formulario.getRawValue();
    const editando = this.editando();
    const guardado = editando ? await this.fachada.actualizar(editando.id, datos) : await this.fachada.crear(datos);
    if (guardado) {
      this.cerrarFormulario();
    }
  }

  protected cancelar(): void {
    this.cerrarFormulario();
    this.fachada.limpiarMensajes();
  }

  private cerrarFormulario(): void {
    this.mostrandoFormulario.set(false);
    this.editando.set(null);
    this.fachada.mostrarMigas(null);
  }

  private armarFiltros(): FiltrosClientes {
    const { q, tipoIdentificacion, activo } = this.filtros.getRawValue();
    return {
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(tipoIdentificacion ? { tipoIdentificacion } : {}),
      ...(activo ? { activo: activo === SI } : {}),
    };
  }

  private editar(cliente: Cliente): void {
    this.editando.set(cliente);
    this.formulario.setValue(convertirADatos(cliente));
    this.formulario.controls.identificacion.disable(); // la API no permite cambiarla
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(MIGA_EDITAR);
    this.mostrandoFormulario.set(true);
  }

  private alternarEstado(cliente: Cliente): void {
    if (!cliente.activo) {
      void this.fachada.cambiarEstado(cliente, true);
      return;
    }
    void this.confirmacion
      .confirmar({ mensaje: CONFIRMAR_DESACTIVAR, etiquetaConfirmar: 'Desactivar', peligro: true })
      .then((aceptado) => {
        if (aceptado) {
          void this.fachada.cambiarEstado(cliente, false);
        }
      });
  }
}
