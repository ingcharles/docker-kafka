import { Component, type OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ANCHOS_TICKET_MM, formatearDinero, formatearFechaHora, tieneTicket } from '@facturacion-frontend/comun';
import {
  Boton, CampoTexto, Selector, ServicioConfirmacion, TablaPaginada, VisorPdf, descargarArchivo, imprimirPdf, imprimirTexto, type AccionTabla, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaComprobantes, LIMITE_REENVIO_MASIVO } from '../../aplicacion/fachada-comprobantes/fachada-comprobantes';
import type { Archivo } from '../../aplicacion/interfaces/archivo';
import { ESTADOS_COMPROBANTE, armarNumero, obtenerNombreEstado, tieneRide } from '../../dominio/comprobante/comprobante';
import type { EstadoComprobante } from '../../dominio/comprobante/tipos/estado-comprobante';
import type { FiltrosComprobantes } from '../../dominio/comprobante/interfaces/filtros-comprobantes';
import type { ResumenComprobante } from '../../dominio/comprobante/interfaces/resumen-comprobante';

const TODOS = '';

// Pantalla "Comprobantes emitidos": búsqueda con filtros (los aplica la API), descargas y acceso al detalle.
@Component({
  selector: 'micro-consulta-comprobantes-comprobantes',
  imports: [Boton, CampoTexto, ReactiveFormsModule, Selector, TablaPaginada, VisorPdf],
  templateUrl: './comprobantes.html',
})
export class Comprobantes implements OnInit {
  protected readonly fachada = inject(FachadaComprobantes);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly opcionesTipo = computed<readonly OpcionSelector[]>(() => [{ valor: TODOS, texto: 'Todos' }, ...this.fachada.tiposComprobante.opciones()]);
  protected readonly opcionesEstado: readonly OpcionSelector[] = [
    { valor: TODOS, texto: 'Todos' },
    ...ESTADOS_COMPROBANTE.map((estado) => ({ valor: estado, texto: obtenerNombreEstado(estado) })),
  ];
  protected readonly filtros = new FormGroup({
    q: new FormControl('', { nonNullable: true }),
    tipo: new FormControl(TODOS, { nonNullable: true }),
    estado: new FormControl(TODOS, { nonNullable: true }),
    desde: new FormControl('', { nonNullable: true }),
    hasta: new FormControl('', { nonNullable: true }),
  });

  protected readonly columnas: readonly ColumnaTabla<ResumenComprobante>[] = [
    { titulo: 'Número', valor: (c) => armarNumero(c), campoOrden: 'secuencial' },
    { titulo: 'Tipo', valor: (c) => this.fachada.tiposComprobante.obtenerTexto(c.tipoComprobante), campoOrden: 'tipoComprobante' },
    { titulo: 'Emisión', valor: (c) => formatearFechaHora(c.fechaEmision), campoOrden: 'fechaEmision' },
    { titulo: 'Comprador', valor: (c) => `${c.compradorIdentificacion} · ${c.compradorRazonSocial}`, campoOrden: 'compradorRazonSocial' },
    { titulo: 'Total', valor: (c) => formatearDinero(c.importeTotal), campoOrden: 'importeTotal' },
    { titulo: 'Estado', valor: (c) => obtenerNombreEstado(c.estado), campoOrden: 'estado' },
  ];

  protected readonly acciones: readonly AccionTabla<ResumenComprobante>[] = [
    { etiqueta: 'Ver el detalle', icono: 'ver', ejecutar: (c) => this.fachada.abrir(c) },
    { etiqueta: 'Ver el RIDE (PDF)', icono: 'pdf', visible: (c) => tieneRide(c), ejecutar: (c) => void this.verRide(c) },
    { etiqueta: 'Descargar el RIDE (PDF)', icono: 'descargar', visible: (c) => tieneRide(c), ejecutar: (c) => void this.entregar(this.fachada.descargarRide(c)) },
    { etiqueta: 'Imprimir el RIDE', icono: 'imprimir', visible: (c) => tieneRide(c), ejecutar: (c) => void this.imprimir(this.fachada.descargarRide(c)) },
    ...ANCHOS_TICKET_MM.map((ancho): AccionTabla<ResumenComprobante> => ({
      etiqueta: `Imprimir el ticket (${ancho} mm)`, icono: 'imprimir', visible: (c) => tieneTicket(c.tipoComprobante),
      ejecutar: (c) => void this.imprimirTicket(this.fachada.descargarTicket(c, ancho), ancho),
    })),
    { etiqueta: 'Descargar el XML', icono: 'factura', ejecutar: (c) => void this.entregar(this.fachada.descargarXml(c)) },
  ];

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.tiposComprobante.cargar();
    void this.fachada.cargar();
  }

  protected filtrar(): void {
    const { q, tipo, estado, desde, hasta } = this.filtros.getRawValue();
    const filtros: FiltrosComprobantes = {
      ...(q.trim() ? { q: q.trim() } : {}),
      ...(tipo ? { tipo } : {}),
      ...(estado ? { estado: estado as EstadoComprobante } : {}),
      ...(desde ? { desde } : {}),
      ...(hasta ? { hasta } : {}),
    };
    void this.fachada.filtrar(filtros);
  }

  protected async reenviarCorreosFallidos(): Promise<void> {
    const confirmado = await this.confirmacion.confirmar({
      mensaje: `¿Reenviar los correos fallidos de la empresa (hasta ${LIMITE_REENVIO_MASIVO} por vez)? Se envían correos reales a los compradores.`,
      etiquetaConfirmar: 'Reenviar',
    });
    if (confirmado) {
      await this.fachada.reenviarCorreosFallidos();
    }
  }

  protected readonly ride = signal<Archivo | null>(null);
  protected readonly viendoRide = signal(false);
  protected readonly tituloRide = signal('');

  protected cerrarRide(): void {
    this.viendoRide.set(false);
    this.ride.set(null);
  }

  private async verRide(comprobante: ResumenComprobante): Promise<void> {
    this.tituloRide.set('RIDE ' + armarNumero(comprobante));
    const archivo = await this.fachada.descargarRide(comprobante);
    if (archivo) {
      this.ride.set(archivo);
      this.viendoRide.set(true);
    }
  }

  private async imprimir(pedido: Promise<Archivo | null>): Promise<void> {
    const archivo = await pedido;
    if (archivo) {
      imprimirPdf(archivo.contenido);
    }
  }

  private async imprimirTicket(pedido: Promise<Archivo | null>, anchoMm: number): Promise<void> {
    const archivo = await pedido;
    if (archivo) {
      imprimirTexto(await archivo.contenido.text(), anchoMm);
    }
  }

  private async entregar(pedido: Promise<Archivo | null>): Promise<void> {
    const archivo = await pedido;
    if (archivo) {
      descargarArchivo(archivo.nombre, archivo.contenido, archivo.tipo);
    }
  }
}
