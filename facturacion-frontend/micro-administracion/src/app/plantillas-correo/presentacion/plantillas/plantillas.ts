import { Component, type OnInit, computed, effect, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { DomSanitizer } from '@angular/platform-browser';
import { formatearFechaHora } from '@facturacion-frontend/comun';
import {
  Avisos,
  AreaTexto, Boton, CampoTexto, obligatorio, Selector, ServicioConfirmacion, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaPlantillas } from '../../aplicacion/fachada-plantillas/fachada-plantillas';
import { ASUNTO_MAXIMO, HTML_MAXIMO, TEXTO_MAXIMO, obtenerTextoAccion } from '../../dominio/plantilla/plantilla';
import type { DatosPlantilla } from '../../dominio/plantilla/interfaces/datos-plantilla';
import type { Plantilla } from '../../dominio/plantilla/interfaces/plantilla';
import type { TipoPlantilla } from '../../dominio/plantilla/tipos/tipo-plantilla';
import type { VersionPlantilla } from '../../dominio/plantilla/interfaces/version-plantilla';

const ACTIVA = 'si';
const INACTIVA = 'no';
const FILAS_HTML = 16;
const FILAS_TEXTO = 6;
const CONFIRMAR_ELIMINAR = 'Los correos de este tipo volverán a salir con la plantilla por defecto. La versión actual queda en el historial.';

// Pantalla "Plantillas de correo": las propias de la empresa, el editor con sus variables y vista previa, y el historial.
@Component({
  selector: 'micro-plantillas-correo-plantillas',
  imports: [Avisos, AreaTexto, Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './plantillas.html',
})
export class Plantillas implements OnInit {
  protected readonly fachada = inject(FachadaPlantillas);
  private readonly confirmacion = inject(ServicioConfirmacion);
  private readonly sanitizador = inject(DomSanitizer);

  protected readonly asuntoMaximo = ASUNTO_MAXIMO;
  protected readonly htmlMaximo = HTML_MAXIMO;
  protected readonly textoMaximo = TEXTO_MAXIMO;
  protected readonly filasHtml = FILAS_HTML;
  protected readonly filasTexto = FILAS_TEXTO;
  protected readonly nombreTipo = (tipo: TipoPlantilla): string => this.fachada.tiposPlantilla.obtenerTexto(tipo);

  protected readonly opcionesTipo = this.fachada.tiposPlantilla.opciones;
  protected readonly opcionesEstado: readonly OpcionSelector[] = [
    { valor: ACTIVA, texto: 'Activa (los correos salen con ella)' },
    { valor: INACTIVA, texto: 'Inactiva (se usa la plantilla por defecto)' },
  ];

  protected readonly tipoElegido = new FormControl<string>('', { nonNullable: true });
  protected readonly formulario = new FormGroup({
    asunto: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    cuerpoHtml: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    cuerpoTexto: new FormControl('', { nonNullable: true }),
    activa: new FormControl(ACTIVA, { nonNullable: true }),
  });

  protected readonly columnas: readonly ColumnaTabla<Plantilla>[] = [
    { titulo: 'Tipo de comprobante', valor: (p) => this.nombreTipo(p.tipoComprobante), campoOrden: 'tipoComprobante' },
    { titulo: 'Versión', numerica: true, valor: (p) => p.version, campoOrden: 'version' },
    { titulo: 'Estado', valor: (p) => (p.activa ? 'Activa' : 'Inactiva') },
    { titulo: 'Actualizada', valor: (p) => formatearFechaHora(p.actualizadoEn), campoOrden: 'actualizadoEn' },
  ];

  protected readonly columnasHistorial: readonly ColumnaTabla<VersionPlantilla>[] = [
    { titulo: 'Versión', numerica: true, valor: (v) => v.version, campoOrden: 'version' },
    { titulo: 'Qué pasó', valor: (v) => obtenerTextoAccion(v.accion) },
    { titulo: 'Asunto', valor: (v) => v.asunto },
    { titulo: 'Registrada', valor: (v) => formatearFechaHora(v.registradoEn), campoOrden: 'registradoEn' },
  ];

  protected readonly acciones = computed<readonly AccionTabla<Plantilla>[]>(() => [
    ...(this.fachada.puedeEscribir()
      ? [{ etiqueta: 'Editar la plantilla', icono: 'editar' as const, ejecutar: (p: Plantilla) => void this.fachada.abrirEditor(p.tipoComprobante) }]
      : []),
    { etiqueta: 'Ver el historial', icono: 'ver', ejecutar: (p) => void this.fachada.verHistorial(p.tipoComprobante) },
    ...(this.fachada.puedeEscribir()
      ? [{ etiqueta: 'Eliminar (volver a la de por defecto)', icono: 'eliminar' as const, ejecutar: (p: Plantilla) => this.eliminar(p.tipoComprobante) }]
      : []),
  ]);

  protected readonly accionesHistorial = computed<readonly AccionTabla<VersionPlantilla>[]>(() =>
    this.fachada.puedeEscribir() ? [{ etiqueta: 'Llevar esta versión al editor', icono: 'editar', ejecutar: (v) => this.fachada.usarVersion(v) }] : [],
  );

  /**
   * El correo armado se muestra dentro de un iframe con `sandbox` vacío: sin scripts, sin formularios y con un origen
   * propio, aislado del shell. Por eso se entrega a `srcdoc` tal cual (Angular quitaría los estilos en línea que usa
   * todo correo). El HTML ya viene limpiado por la API.
   */
  protected readonly documentoVistaPrevia = computed(() => {
    const vista = this.fachada.vistaPrevia();
    return vista ? this.sanitizador.bypassSecurityTrustHtml(vista.html) : null;
  });

  constructor() {
    // Al abrir un tipo, cargar la de por defecto o llevar una versión del historial, el formulario toma ese texto.
    effect(() => {
      const edicion = this.fachada.edicion();
      if (edicion) {
        this.llenarFormulario(edicion.datos);
      }
    });
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
    void this.cargarTipos();
  }

  protected abrirTipoElegido(): void {
    if (this.tipoElegido.value !== '') {
      void this.fachada.abrirEditor(this.tipoElegido.value);
    }
  }

  protected armarVistaPrevia(): void {
    void this.fachada.armarVistaPrevia(this.leerFormulario());
  }

  protected guardar(): void {
    void this.fachada.guardar(this.leerFormulario());
  }

  /** Carga los tipos de la base de datos y deja elegido el primero. */
  private async cargarTipos(): Promise<void> {
    await this.fachada.tiposPlantilla.cargar();
    if (this.tipoElegido.value === '') {
      this.tipoElegido.setValue(this.opcionesTipo()[0]?.valor ?? '');
    }
  }

  private eliminar(tipo: TipoPlantilla): void {
    void this.confirmacion
      .confirmar({ mensaje: CONFIRMAR_ELIMINAR, etiquetaConfirmar: 'Eliminar plantilla', peligro: true })
      .then((aceptado) => {
        if (aceptado) {
          void this.fachada.eliminar(tipo);
        }
      });
  }

  private leerFormulario(): DatosPlantilla {
    const { asunto, cuerpoHtml, cuerpoTexto, activa } = this.formulario.getRawValue();
    return { asunto, cuerpoHtml, cuerpoTexto, activa: activa === ACTIVA };
  }

  private llenarFormulario(datos: DatosPlantilla): void {
    this.formulario.setValue({
      asunto: datos.asunto,
      cuerpoHtml: datos.cuerpoHtml,
      cuerpoTexto: datos.cuerpoTexto,
      activa: datos.activa ? ACTIVA : INACTIVA,
    });
  }
}
