import { Injectable, computed, inject, signal } from '@angular/core';
import { buscarPredeterminado, ErrorApi, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { AVISO_SIN_CLIENTES, AVISO_SIN_ITEMS } from '../../dominio/busqueda/busqueda';
import { COMPRADOR_VACIO, CONSUMIDOR_FINAL, aComprador } from '../../dominio/cliente/cliente';
import type { Cliente } from '../../dominio/cliente/interfaces/cliente';
import { ERROR_SIN_EMPRESA, ERROR_SIN_PUNTO_VENTA, elegirPorCodigo } from '../../dominio/emisor/emisor';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { Establecimiento } from '../../dominio/emisor/interfaces/establecimiento';
import type { PuntoEmision } from '../../dominio/emisor/interfaces/punto-emision';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { OpcionCatalogo } from '../../dominio/emitido/interfaces/opcion-catalogo';
import { FORMA_PAGO_POR_DEFECTO, calcularTotalesFactura, validarFactura } from '../../dominio/factura/factura';
import type { BorradorFactura } from '../../dominio/factura/interfaces/borrador-factura';
import type { CampoAdicional } from '../../dominio/factura/interfaces/campo-adicional';
import type { Comprador } from '../../dominio/factura/interfaces/comprador';
import type { DatosAdicional } from '../../dominio/factura/interfaces/datos-adicional';
import type { DatosPago } from '../../dominio/factura/interfaces/datos-pago';
import type { PagoComprobante } from '../../dominio/factura/interfaces/pago-comprobante';
import { cambiarLinea, crearLineaDesdeFactura, crearLineaDesdeItem, crearLineaManual } from '../../dominio/linea/linea';
import type { CambiosLinea } from '../../dominio/linea/interfaces/cambios-linea';
import type { LineaFacturada } from '../../dominio/factura-emitida/interfaces/linea-facturada';
import type { ItemVendible } from '../../dominio/linea/interfaces/item-vendible';
import type { LineaComprobante } from '../../dominio/linea/interfaces/linea-comprobante';
import { filtrarTarifasIva } from '../../dominio/tarifa/tarifa';
import type { TarifaImpuesto } from '../../dominio/tarifa/interfaces/tarifa-impuesto';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { BUSQUEDA_CLIENTES, BUSQUEDA_ITEMS, CATALOGOS_SRI, EMISION_FACTURA, LECTURA_EMISOR } from '../puertos';

export const AVISO_EMITIDA = 'Factura emitida. Se firma y se envía al SRI en segundo plano.';
export const AVISO_REPETIDA = 'Esta factura ya se había emitido: no se creó otra.';
export const MODULO_CONSULTA = 'consulta-comprobantes';
export const RUTA_DETALLE = 'comprobantes';

/** Errores tras los que se puede reintentar con la misma clave: la API no llegó a rechazar los datos. */
const ESTADOS_REINTENTABLES: readonly number[] = [408, 409, 429];
const ESTADO_ERROR_CLIENTE_DESDE = 400;
const ESTADO_ERROR_CLIENTE_HASTA = 499;
const CENTAVOS = 100;

function esRechazoDefinitivo(error: unknown): boolean {
  return (
    error instanceof ErrorApi &&
    error.estado >= ESTADO_ERROR_CLIENTE_DESDE &&
    error.estado <= ESTADO_ERROR_CLIENTE_HASTA &&
    !ESTADOS_REINTENTABLES.includes(error.estado)
  );
}

const PAGO_INICIAL: PagoComprobante = { clave: 0, formaPago: FORMA_PAGO_POR_DEFECTO, total: null, plazo: '', unidadTiempo: '' };

// Caso de uso "emitir una factura": arma el borrador (comprador, líneas, pagos), calcula los totales como el servidor
// y lo emite con una clave de idempotencia que se conserva mientras se reintenta el mismo envío. Los demás comprobantes con
// comprador y detalle (nota de crédito...) la extienden: cambian qué se valida (`armarErrores`), cómo se envía (`enviar`) y los avisos.
@Injectable()
export class FachadaFactura extends EstadoAcciones {
  private readonly emisor = inject(LECTURA_EMISOR);
  private readonly catalogos = inject(CATALOGOS_SRI);
  private readonly items = inject(BUSQUEDA_ITEMS);
  private readonly clientes = inject(BUSQUEDA_CLIENTES);
  private readonly emision = inject(EMISION_FACTURA);

  private claveIdempotencia: string | null = null;
  /** Clave para la próxima línea, forma de pago o dato adicional (la 0 es la forma de pago inicial). */
  private siguienteClave = 1;

  readonly errorCarga = signal<string | undefined>(undefined);
  readonly empresa = signal<EmpresaEmisora | null>(null);
  readonly establecimientos = signal<readonly Establecimiento[]>([]);
  readonly puntos = signal<readonly PuntoEmision[]>([]);
  readonly establecimiento = signal<Establecimiento | null>(null);
  readonly puntoEmision = signal<PuntoEmision | null>(null);

  readonly tarifas = signal<readonly TarifaImpuesto[]>([]);
  readonly leyendasRimpe = signal<readonly OpcionCatalogo[]>([]);
  readonly formasPago = signal<readonly OpcionCatalogo[]>([]);
  readonly tiposIdentificacion = signal<readonly OpcionCatalogo[]>([]);
  readonly tarifasIva = computed(() => filtrarTarifasIva(this.tarifas()));

  readonly comprador = signal<Comprador>(COMPRADOR_VACIO);
  readonly lineas = signal<readonly LineaComprobante[]>([]);
  readonly pagos = signal<readonly PagoComprobante[]>([PAGO_INICIAL]);
  readonly adicionales = signal<readonly CampoAdicional[]>([]);

  readonly itemsEncontrados = signal<readonly ItemVendible[]>([]);
  readonly clientesEncontrados = signal<readonly Cliente[]>([]);
  readonly avisoClientes = signal<string | undefined>(undefined);
  readonly avisoItems = signal<string | undefined>(undefined);
  readonly emitido = signal<ComprobanteEmitido | null>(null);

  readonly totales = computed(() => calcularTotalesFactura(this.lineas()));
  /** Con una sola forma de pago, su valor es siempre el total; con varias, el usuario reparte el total. */
  readonly pagosEfectivos = computed<readonly PagoComprobante[]>(() => {
    const pagos = this.pagos();
    return pagos.length === 1 ? [{ ...pagos[0], total: this.totales().importeTotal }] : pagos;
  });
  /** Lo que falta repartir entre las formas de pago (negativo si se pasó). */
  readonly porAsignar = computed(() => {
    const asignado = this.pagosEfectivos().reduce((suma, pago) => suma + Math.round((pago.total ?? 0) * CENTAVOS), 0);
    return (Math.round(this.totales().importeTotal * CENTAVOS) - asignado) / CENTAVOS;
  });
  readonly puntoVenta = computed<PuntoVenta | null>(() => {
    const establecimiento = this.establecimiento();
    const puntoEmision = this.puntoEmision();
    return establecimiento && puntoEmision ? { establecimiento, puntoEmision } : null;
  });

  async cargar(): Promise<void> {
    this.errorCarga.set(undefined);
    try {
      const [empresa, tarifas, formasPago, tiposIdentificacion, leyendasRimpe] = await Promise.all([
        this.emisor.obtenerEmpresa(),
        this.catalogos.listarTarifas(),
        this.catalogos.listarFormasPago(),
        this.catalogos.listarTiposIdentificacion(),
        this.catalogos.listarLeyendasRimpe(),
      ]);
      this.tarifas.set(tarifas);
      this.formasPago.set(formasPago);
      this.leyendasRimpe.set(leyendasRimpe);
      this.tiposIdentificacion.set(tiposIdentificacion);
      this.aplicarPredeterminados();
      this.empresa.set(empresa);
      if (!empresa) {
        this.errorCarga.set(ERROR_SIN_EMPRESA);
        return;
      }
      const establecimientos = await this.emisor.listarEstablecimientos(empresa.id);
      this.establecimientos.set(establecimientos);
      await this.elegirEstablecimiento(elegirPorCodigo(establecimientos, empresa.establecimientoDefecto)?.id ?? '');
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  async elegirEstablecimiento(id: string): Promise<void> {
    const empresa = this.empresa();
    const establecimiento = this.establecimientos().find((opcion) => opcion.id === id) ?? null;
    this.establecimiento.set(establecimiento);
    this.puntos.set([]);
    this.puntoEmision.set(null);
    if (!empresa || !establecimiento) {
      return;
    }
    try {
      const puntos = await this.emisor.listarPuntos(empresa.id, establecimiento.id);
      this.puntos.set(puntos);
      this.puntoEmision.set(elegirPorCodigo(puntos, empresa.puntoEmisionDefecto));
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    }
  }

  elegirPunto(id: string): void {
    this.puntoEmision.set(this.puntos().find((opcion) => opcion.id === id) ?? null);
  }

  cambiarComprador(comprador: Comprador): void {
    this.comprador.set(comprador);
  }

  usarConsumidorFinal(): void {
    this.comprador.set(CONSUMIDOR_FINAL);
    this.clientesEncontrados.set([]);
    this.avisoClientes.set(undefined);
  }

  usarCliente(cliente: Cliente): void {
    this.comprador.set(aComprador(cliente));
    this.clientesEncontrados.set([]);
    this.avisoClientes.set(undefined);
  }

  async buscarClientes(texto: string): Promise<void> {
    await this.buscar(texto, (limpio) => this.clientes.buscar(limpio), this.clientesEncontrados, this.avisoClientes, AVISO_SIN_CLIENTES);
  }

  async buscarItems(texto: string): Promise<void> {
    await this.buscar(texto, (limpio) => this.items.buscar(limpio), this.itemsEncontrados, this.avisoItems, AVISO_SIN_ITEMS);
  }

  agregarItem(item: ItemVendible): void {
    this.lineas.update((lineas) => [...lineas, crearLineaDesdeItem(this.siguienteClave++, item, this.tarifas())]);
    this.itemsEncontrados.set([]);
  }

  /** Cambia el detalle por el de una factura ya emitida. */
  protected reemplazarLineas(lineas: readonly LineaFacturada[]): void {
    this.lineas.set(lineas.map((linea) => crearLineaDesdeFactura(this.siguienteClave++, linea, this.tarifas())));
  }

    agregarLineaManual(): void {
    this.avisoItems.set(undefined);
    const ivaPorDefecto = (buscarPredeterminado(this.tarifasIva()) ?? this.tarifasIva()[0])?.codigoPorcentaje ?? '';
    this.lineas.update((lineas) => [...lineas, crearLineaManual(this.siguienteClave++, ivaPorDefecto, this.tarifas())]);
  }

  cambiarLinea(clave: number, cambios: CambiosLinea): void {
    this.lineas.update((lineas) => lineas.map((linea) => (linea.clave === clave ? cambiarLinea(linea, cambios, this.tarifas()) : linea)));
  }

  /** Deja el detalle como estaba, al cancelar un cambio. */
  restaurarLineas(lineas: readonly LineaComprobante[]): void {
    this.lineas.set(lineas);
  }

  quitarLinea(clave: number): void {
    this.lineas.update((lineas) => lineas.filter((linea) => linea.clave !== clave));
  }

  /** Al pasar de una a dos formas de pago, la primera conserva el total que tenía. */
  agregarPago(datos: DatosPago): void {
    this.pagos.set([...this.pagosEfectivos(), { ...datos, clave: this.siguienteClave++ }]);
  }

  cambiarPago(pago: PagoComprobante): void {
    this.pagos.update((pagos) => pagos.map((actual) => (actual.clave === pago.clave ? pago : actual)));
  }

  quitarPago(clave: number): void {
    this.pagos.update((pagos) => (pagos.length > 1 ? pagos.filter((pago) => pago.clave !== clave) : pagos));
  }

  agregarAdicional(datos: DatosAdicional): void {
    this.adicionales.update((campos) => [...campos, { ...datos, clave: this.siguienteClave++ }]);
  }

  cambiarAdicional(campo: CampoAdicional): void {
    this.adicionales.update((campos) => campos.map((actual) => (actual.clave === campo.clave ? campo : actual)));
  }

  quitarAdicional(clave: number): void {
    this.adicionales.update((campos) => campos.filter((campo) => campo.clave !== clave));
  }

  /** El borrador tal como se enviaría (con los pagos efectivos). */
  armarBorrador(): BorradorFactura {
    return { comprador: this.comprador(), lineas: this.lineas(), pagos: this.pagosEfectivos(), adicionales: this.adicionales() };
  }

  /** Valida sin llamar a la API; la pantalla confirma con el usuario solo si no hay errores. */
  /** Cuántas veces se intentó validar o emitir; las filas del formulario lo usan para marcar sus campos con error. */
  readonly intentosValidacion = signal(0);

  validar(): boolean {
    this.limpiarMensajes();
    this.intentosValidacion.update((intentos) => intentos + 1);
    if (!this.empresa()) {
      return this.fallar([ERROR_SIN_EMPRESA]);
    }
    if (!this.puntoVenta()) {
      return this.fallar([ERROR_SIN_PUNTO_VENTA]);
    }
    const errores = this.armarErrores();
    return errores.length > 0 ? this.fallar(errores) : true;
  }

  /** Los errores del borrador; cada tipo de comprobante pone sus reglas. */
  protected armarErrores(): string[] {
    return validarFactura(this.armarBorrador());
  }

  /** Envía el comprobante a su API; cada tipo de comprobante usa su puerto. */
  protected enviar(emisor: EmpresaEmisora, puntoVenta: PuntoVenta, clave: string): Promise<ComprobanteEmitido> {
    return this.emision.emitir({ emisor, puntoVenta, borrador: this.armarBorrador() }, clave);
  }

  /** Solo la nota de crédito puede marcar líneas como mercadería devuelta. */
  readonly permiteDevolver: boolean = false;

  protected readonly avisoEmitido: string = AVISO_EMITIDA;
  protected readonly avisoRepetido: string = AVISO_REPETIDA;

  async emitir(): Promise<boolean> {
    const emisor = this.empresa();
    const puntoVenta = this.puntoVenta();
    if (!this.validar() || !emisor || !puntoVenta) {
      return false;
    }
    this.claveIdempotencia ??= crypto.randomUUID();
    const clave = this.claveIdempotencia;
    const emitida = await this.ejecutar(this.avisoEmitido, async () => {
      try {
        this.emitido.set(await this.enviar(emisor, puntoVenta, clave));
        this.claveIdempotencia = null;
      } catch (error) {
        if (esRechazoDefinitivo(error)) {
          this.claveIdempotencia = null; // la API rechazó estos datos: al corregirlos es otra emisión
        }
        throw error;
      }
    });
    if (emitida && this.emitido()?.repetida) {
      this.aviso.set(this.avisoRepetido);
    }
    return emitida;
  }

  verEnConsulta(): void {
    const emitido = this.emitido();
    if (emitido) {
      this.shell.abrirEnModulo(MODULO_CONSULTA, `${RUTA_DETALLE}/${emitido.id}`);
    }
  }

  /** Empieza otro comprobante con el mismo punto de venta. */
  nuevoComprobante(): void {
    this.comprador.set(this.crearCompradorVacio());
    this.lineas.set([]);
    this.pagos.set([this.crearPagoInicial()]);
    this.adicionales.set([]);
    this.emitido.set(null);
    this.claveIdempotencia = null;
    this.limpiarMensajes();
    // El formulario nuevo empieza limpio: sin esto sus campos nacen marcados como si ya se hubiera intentado emitir.
    this.intentosValidacion.set(0);
  }

  /** Pone lo que los catálogos marcan como predeterminado en lo que la persona todavía no ha tocado. */
  protected aplicarPredeterminados(): void {
    if (this.comprador() === COMPRADOR_VACIO) {
      this.comprador.set(this.crearCompradorVacio());
    }
    if (this.pagos().length === 1 && this.pagos()[0] === PAGO_INICIAL) {
      this.pagos.set([this.crearPagoInicial()]);
    }
  }

  private crearCompradorVacio(): Comprador {
    return { ...COMPRADOR_VACIO, tipoIdentificacion: buscarPredeterminado(this.tiposIdentificacion())?.codigo ?? COMPRADOR_VACIO.tipoIdentificacion };
  }

  private crearPagoInicial(): PagoComprobante {
    return { ...PAGO_INICIAL, formaPago: buscarPredeterminado(this.formasPago())?.codigo ?? PAGO_INICIAL.formaPago };
  }

  private async buscar<T>(texto: string, consultar: (limpio: string) => Promise<readonly T[]>, destino: { set(valor: readonly T[]): void }, aviso: { set(valor: string | undefined): void }, sinResultados: string): Promise<void> {
    const limpio = texto.trim();
    aviso.set(undefined);
    if (!limpio) {
      destino.set([]);
      return;
    }
    try {
      const encontrados = await consultar(limpio);
      destino.set(encontrados);
      if (encontrados.length === 0) {
        aviso.set(sinResultados);
      }
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }
}
