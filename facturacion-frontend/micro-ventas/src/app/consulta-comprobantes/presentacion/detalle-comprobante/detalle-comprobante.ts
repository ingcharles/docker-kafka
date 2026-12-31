import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero, formatearFecha, formatearFechaHora, obtenerHoyEcuador, tieneTicket } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  AreaTexto, Boton, CampoTexto, Selector, descargarArchivo, imprimirTexto, obligatorio, ServicioConfirmacion, TablaPaginada, ValidarEnvio, VisorPdf, type ColumnaTabla, } from '@facturacion-frontend/ui';
import { FachadaDetalle } from '../../aplicacion/fachada-detalle/fachada-detalle';
import type { Archivo } from '../../aplicacion/interfaces/archivo';
import { MOTIVO_ANULACION_MAXIMO, armarNumero, calcularIvaLinea, calcularTotalLinea, puedeAnular, puedeReenviarCorreo, puedeReintentar, tieneRide } from '../../dominio/comprobante/comprobante';
import type { DatosAnulacion } from '../../dominio/comprobante/interfaces/datos-anulacion';
import type { DetalleComprobante as Comprobante } from '../../dominio/comprobante/interfaces/detalle-comprobante';
import type { LineaComprobante } from '../../dominio/comprobante/interfaces/linea-comprobante';
import { obtenerNombreOrigen, puedeReabrirConsulta } from '../../dominio/historial/historial';

const FILAS_MOTIVO = 3;
const ACEPTADA = 'SI';
// Mediodía en Ecuador: una fecha sin hora no se corre al día anterior al mostrarla.
const MEDIODIA_ECUADOR = 'T12:00:00-05:00';

// Pantalla "Detalle del comprobante": datos, líneas, línea de tiempo (proceso, SRI, correo) y acciones de recuperación.
@Component({
  selector: 'micro-consulta-comprobantes-detalle-comprobante',
  imports: [Alerta, Avisos, AreaTexto, Boton, CampoTexto, Selector, ReactiveFormsModule, TablaPaginada, ValidarEnvio, VisorPdf],
  templateUrl: './detalle-comprobante.html',
})
export class DetalleComprobante {
  protected readonly fachada = inject(FachadaDetalle);
  private readonly confirmacion = inject(ServicioConfirmacion);
  readonly id = input.required<string>();

  protected readonly dinero = formatearDinero;
  protected readonly fecha = formatearFechaHora;
  protected readonly nombreOrigen = obtenerNombreOrigen;
  protected readonly filasMotivo = FILAS_MOTIVO;
  protected readonly motivoMaximo = MOTIVO_ANULACION_MAXIMO;

  protected readonly numero = computed(() => {
    const comprobante = this.fachada.comprobante();
    return comprobante ? armarNumero(comprobante) : '';
  });
  protected readonly conRide = computed(() => this.cumple(tieneRide));
  protected readonly reenviable = computed(() => this.cumple(puedeReenviarCorreo));
  protected readonly anulable = computed(() => this.cumple(puedeAnular));
  protected readonly reintentable = computed(() => this.cumple(puedeReintentar));
  protected readonly reabrible = computed(() => puedeReabrirConsulta(this.fachada.historial().envio));

  protected readonly anulando = signal(false);
  protected readonly anulacion = new FormGroup({
    motivo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    fechaAnulacion: new FormControl('', { nonNullable: true }),
    aceptadaPorReceptor: new FormControl('', { nonNullable: true }),
  });

  protected readonly opcionesAceptacion = [{ valor: ACEPTADA, texto: 'Sí, la aceptó' }, { valor: 'NO', texto: 'Todavía no' }];
  protected readonly prohibidaAnulacion = computed(() => this.anulable() && this.fachada.condicionAnulacion()?.permitida === false);
  protected readonly fechaLimite = computed(() => this.fachada.condicionAnulacion()?.fechaLimite ?? null);
  protected readonly plazoVencido = computed(() => (this.fechaLimite() ?? obtenerHoyEcuador()) < obtenerHoyEcuador());
  protected readonly textoFechaLimite = computed(() => {
    const limite = this.fechaLimite();
    return limite ? formatearFecha(limite + MEDIODIA_ECUADOR) : '';
  });

  protected readonly columnasLineas: readonly ColumnaTabla<LineaComprobante>[] = [
    { titulo: 'Código', valor: (linea) => linea.codigoPrincipal },
    { titulo: 'Descripción', valor: (linea) => linea.descripcion },
    { titulo: 'Cantidad', numerica: true, valor: (linea) => linea.cantidad },
    { titulo: 'Precio unitario', numerica: true, valor: (linea) => formatearDinero(linea.precioUnitario) },
    { titulo: 'Descuento', numerica: true, valor: (linea) => formatearDinero(linea.descuento) },
    { titulo: 'Subtotal', numerica: true, valor: (linea) => formatearDinero(linea.precioTotalSinImpuesto) },
    { titulo: 'IVA', numerica: true, valor: (linea) => formatearDinero(calcularIvaLinea(linea)) },
    { titulo: 'Total', numerica: true, valor: (linea) => formatearDinero(calcularTotalLinea(linea)) },
  ];

  constructor() {
    // El mismo componente sirve otro comprobante si cambia la ruta.
    effect(() => {
      const id = this.id();
      this.anulando.set(false);
      void this.cargar(id);
    });
  }

  protected readonly ride = signal<Archivo | null>(null);
  protected readonly viendoRide = signal(false);

  protected async verRide(): Promise<void> {
    const archivo = await this.fachada.descargarRide();
    if (archivo) {
      this.ride.set(archivo);
      this.viendoRide.set(true);
    }
  }

  protected cerrarRide(): void {
    this.viendoRide.set(false);
    this.ride.set(null);
  }

  protected readonly conTicket = computed(() => tieneTicket(this.fachada.comprobante()?.tipoComprobante ?? ''));

  protected async imprimirTicket(): Promise<void> {
    const archivo = await this.fachada.descargarTicket();
    if (archivo) {
      imprimirTexto(await archivo.contenido.text(), archivo.anchoMm);
    }
  }

  protected descargarXml(): void {
    void this.entregar(this.fachada.descargarXml());
  }

  protected async reenviarCorreo(): Promise<void> {
    const comprobante = this.fachada.comprobante();
    const confirmado = await this.confirmacion.confirmar({
      mensaje: `¿Reenviar el RIDE y el XML de ${this.numero()} a ${comprobante?.compradorCorreo}? Se envía un correo real al comprador.`,
      etiquetaConfirmar: 'Reenviar',
    });
    if (confirmado) {
      await this.fachada.reenviarCorreo();
    }
  }

  protected async reintentar(): Promise<void> {
    const confirmado = await this.confirmacion.confirmar({
      mensaje: `¿Volver a mandar el último paso del proceso de ${this.numero()}? Si ya se había hecho, no se repite.`,
      etiquetaConfirmar: 'Reintentar',
    });
    if (confirmado) {
      await this.fachada.reintentar();
    }
  }

  protected async reabrirConsulta(): Promise<void> {
    await this.fachada.reabrirConsulta();
  }

  protected async anular(): Promise<void> {
    const confirmado = await this.confirmacion.confirmar({
      mensaje: `¿Registrar la anulación de ${this.numero()}? Hazlo solo después de anularlo en el portal del SRI; no se puede deshacer.`,
      etiquetaConfirmar: 'Registrar la anulación',
      peligro: true,
    });
    if (confirmado && (await this.fachada.anular(this.obtenerDatosAnulacion()))) {
      this.anulando.set(false);
      this.anulacion.reset();
    }
  }

  private obtenerDatosAnulacion(): DatosAnulacion {
    const valores = this.anulacion.getRawValue();
    return { ...valores, aceptadaPorReceptor: valores.aceptadaPorReceptor === ACEPTADA };
  }

  private cumple(regla: (comprobante: Comprobante) => boolean): boolean {
    const comprobante = this.fachada.comprobante();
    return comprobante !== null && regla(comprobante);
  }

  private async cargar(id: string): Promise<void> {
    void this.fachada.tiposComprobante.cargar();
    await this.fachada.cargarPermisos();
    await this.fachada.cargar(id);
    this.fachada.mostrarMigas(this.numero() || null);
  }

  private async entregar(pedido: Promise<Archivo | null>): Promise<void> {
    const archivo = await pedido;
    if (archivo) {
      descargarArchivo(archivo.nombre, archivo.contenido, archivo.tipo);
    }
  }
}
