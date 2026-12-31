import { Component, computed, inject, type OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { formatearDinero, obtenerHoyEcuador } from '@facturacion-frontend/comun';
import { Alerta, Avisos, Boton, CampoTexto, conFormato, DialogoFormulario, obligatorio, Selector, SelectorPaginado, ServicioConfirmacion,
  TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaSuscripciones } from '../../aplicacion/fachada-suscripciones/fachada-suscripciones';
import type { PagoSuscripcion } from '../../dominio/suscripciones/interfaces/pago-suscripcion';
import type { Suscripcion } from '../../dominio/suscripciones/interfaces/suscripcion';
import { describirCupo, describirDia, describirEstado, describirVigencia, ERROR_IMPORTE, OPCIONES_ESTADO_SUSCRIPCION,
  PATRON_IMPORTE, AVISO_EMPRESA_QUE_FACTURA, TEXTO_TODA_LA_EMPRESA } from '../../dominio/suscripciones/suscripciones';
import { EmisorPlanes } from '../emisor-planes/emisor-planes';

const TODAS_LAS_EMPRESAS: OpcionSelector = { valor: '', texto: 'Todas' };
const CONFIRMAR_ANULACION = 'La empresa deja de poder emitir con esta suscripción. No se deshace.';

// Pantalla "Suscripciones y pagos": el super administrador vende un plan a una empresa, registra lo que paga y lo anula.
@Component({
  selector: 'micro-super-administracion-suscripciones',
  imports: [Alerta, Avisos, Boton, CampoTexto, DialogoFormulario, EmisorPlanes, ReactiveFormsModule, Selector, SelectorPaginado, TablaPaginada, ValidarEnvio],
  templateUrl: './suscripciones.html',
})
export class Suscripciones implements OnInit {
  protected readonly fachada = inject(FachadaSuscripciones);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly opcionesEstado: readonly OpcionSelector[] = OPCIONES_ESTADO_SUSCRIPCION;
  protected readonly textoTodaLaEmpresa = TEXTO_TODA_LA_EMPRESA;
  protected readonly avisoEmpresaQueFactura = AVISO_EMPRESA_QUE_FACTURA;
  private readonly rucDelAlta = signal('');
  /** La empresa del alta es la que factura los planes: se avisa, sin impedir la suscripción. */
  protected readonly eligioALaQueFactura = computed(() => this.rucDelAlta() !== '' && this.rucDelAlta() === this.fachada.emisor()?.ruc);
  protected readonly opcionesEstablecimiento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.establecimientos().map((codigo) => ({ valor: codigo, texto: codigo })));
  protected readonly opcionesEmpresa = computed<readonly OpcionSelector[]>(() =>
    this.fachada.empresas().map((empresa) => ({ valor: empresa.ruc, texto: `${empresa.ruc} · ${empresa.razonSocial}` })));
  protected readonly opcionesFiltroEmpresa = computed<readonly OpcionSelector[]>(() => [TODAS_LAS_EMPRESAS, ...this.opcionesEmpresa()]);
  protected readonly columnas: readonly ColumnaTabla<Suscripcion>[] = [
    { titulo: 'RUC', valor: (fila) => fila.ruc },
    { titulo: 'Cliente', valor: (fila) => fila.compradorRazonSocial },
    { titulo: 'Establecimiento', valor: (fila) => fila.establecimiento ?? TEXTO_TODA_LA_EMPRESA },
    { titulo: 'Plan', valor: (fila) => fila.planDescripcion },
    { titulo: 'Comprobantes', valor: describirCupo },
    { titulo: 'Total', numerica: true, valor: (fila) => formatearDinero(fila.total) },
    { titulo: 'Saldo', numerica: true, valor: (fila) => formatearDinero(fila.saldo) },
    { titulo: 'Estado', valor: (fila) => describirEstado(fila, obtenerHoyEcuador()) },
    { titulo: 'Vigencia', valor: describirVigencia },
  ];
  protected readonly columnasPagos: readonly ColumnaTabla<PagoSuscripcion>[] = [
    { titulo: 'Fecha', valor: (pago) => describirDia(pago.pagadoEn) },
    { titulo: 'Forma de pago', valor: (pago) => this.fachada.formasPago.obtenerTexto(pago.formaPago) },
    { titulo: 'Valor', numerica: true, valor: (pago) => formatearDinero(pago.valor) },
    { titulo: 'Retenido', numerica: true, valor: (pago) => formatearDinero(pago.valorRetenido) },
    { titulo: 'Referencia', valor: (pago) => pago.referencia ?? '' },
  ];
  protected readonly acciones = computed<readonly AccionTabla<Suscripcion>[]>(() => {
    const verPagos: AccionTabla<Suscripcion> = { etiqueta: 'Ver los pagos', icono: 'ver', ejecutar: (fila) => this.abrirPagos(fila) };
    return this.fachada.puedeEscribir()
      ? [
          verPagos,
          { etiqueta: 'Registrar un pago', icono: 'agregar', visible: (fila) => fila.estado === 'PENDIENTE_PAGO', ejecutar: (fila) => this.abrirPago(fila) },
          { etiqueta: 'Anular la suscripción', icono: 'eliminar', visible: (fila) => fila.estado !== 'ANULADA', ejecutar: (fila) => void this.anular(fila) },
        ]
      : [verPagos];
  });

  protected readonly mostrandoAlta = signal(false);
  /** La suscripción que se está pagando; null con el diálogo cerrado. */
  protected readonly pagando = signal<Suscripcion | null>(null);
  protected readonly mostrandoPagos = signal(false);

  protected readonly filtros = new FormGroup({
    ruc: new FormControl('', { nonNullable: true }),
    estado: new FormControl('', { nonNullable: true }),
  });
  protected readonly alta = new FormGroup({
    ruc: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    establecimiento: new FormControl('', { nonNullable: true }),
    planCodigo: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    compradorRazonSocial: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    compradorDireccion: new FormControl('', { nonNullable: true }),
    compradorCorreo: new FormControl('', { nonNullable: true }),
  });
  protected readonly pago = new FormGroup({
    formaPago: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    valor: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_IMPORTE, ERROR_IMPORTE)] }),
    valorRetenido: new FormControl('', { nonNullable: true, validators: [conFormato(PATRON_IMPORTE, ERROR_IMPORTE)] }),
    referencia: new FormControl('', { nonNullable: true }),
    pagadoEn: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // Al elegir la empresa se llenan los datos con los que se le factura.
    this.alta.controls.ruc.valueChanges.pipe(takeUntilDestroyed()).subscribe((ruc) => {
      const empresa = this.fachada.empresas().find((candidata) => candidata.ruc === ruc);
      this.alta.patchValue({
        establecimiento: '', compradorRazonSocial: empresa?.razonSocial ?? '', compradorDireccion: empresa?.direccionMatriz ?? '',
      });
      this.rucDelAlta.set(ruc ?? '');
      void this.fachada.cargarEstablecimientos(ruc ?? '');
    });
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargarEmpresas();
    void this.fachada.formasPago.cargar();
    void this.fachada.listado.cargar();
  }

  protected filtrar(): void {
    const { ruc, estado } = this.filtros.getRawValue();
    void this.fachada.listado.aplicarFiltros({ ...(ruc ? { ruc } : {}), ...(estado ? { estado } : {}) });
  }

  protected alternarAlta(): void {
    this.fachada.limpiarMensajes();
    this.alta.reset();
    // Los planes se piden cada vez: pueden haberse activado en el catálogo hace un momento.
    void this.fachada.planes.cargar(true);
    this.mostrandoAlta.update((visible) => !visible);
  }

  protected async crear(): Promise<void> {
    if (await this.fachada.crear(this.alta.getRawValue())) {
      this.mostrandoAlta.set(false);
    }
  }

  protected cerrarPago(): void {
    this.pagando.set(null);
  }

  protected async registrarPago(): Promise<void> {
    const suscripcion = this.pagando();
    if (suscripcion && (await this.fachada.registrarPago(suscripcion, this.pago.getRawValue()))) {
      this.cerrarPago();
    }
  }

  protected cerrarPagos(): void {
    this.mostrandoPagos.set(false);
  }

  private abrirPago(suscripcion: Suscripcion): void {
    this.fachada.limpiarMensajes();
    this.pago.reset({ valor: String(suscripcion.saldo), pagadoEn: obtenerHoyEcuador(), formaPago: this.fachada.formasPago.predeterminado() ?? '' });
    this.pagando.set(suscripcion);
  }

  private abrirPagos(suscripcion: Suscripcion): void {
    this.mostrandoPagos.set(true);
    void this.fachada.pagos.aplicarFiltros({ suscripcionId: suscripcion.id });
  }

  private async anular(suscripcion: Suscripcion): Promise<void> {
    if (await this.confirmacion.confirmar({ mensaje: CONFIRMAR_ANULACION, etiquetaConfirmar: 'Anular', peligro: true })) {
      await this.fachada.anular(suscripcion.id);
    }
  }
}
