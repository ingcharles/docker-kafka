// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato.
import type { BusquedaFacturas } from './interfaces/busqueda-facturas';
import type { FacturaEmitida } from '../dominio/factura-emitida/interfaces/factura-emitida';
import type { LineaFacturada } from '../dominio/factura-emitida/interfaces/linea-facturada';
import type { LecturaRide } from './interfaces/lectura-ride';
import type { Cliente } from '../dominio/cliente/interfaces/cliente';
import type { EmpresaEmisora } from '../dominio/emisor/interfaces/empresa-emisora';
import type { Establecimiento } from '../dominio/emisor/interfaces/establecimiento';
import type { PuntoEmision } from '../dominio/emisor/interfaces/punto-emision';
import type { ComprobanteEmitido } from '../dominio/emitido/interfaces/comprobante-emitido';
import type { OpcionCatalogo } from '../dominio/emitido/interfaces/opcion-catalogo';
import type { CodigoRetencion } from '../dominio/retencion/interfaces/codigo-retencion';
import type { ItemVendible } from '../dominio/linea/interfaces/item-vendible';
import type { TarifaImpuesto } from '../dominio/tarifa/interfaces/tarifa-impuesto';
import type { BusquedaClientes } from './interfaces/busqueda-clientes';
import type { BusquedaItems } from './interfaces/busqueda-items';
import type { CatalogosSri } from './interfaces/catalogos-sri';
import type { EmisionComprobante } from './interfaces/emision-comprobante';
import type { LecturaEmisor } from './interfaces/lectura-emisor';
import type { Shell } from './interfaces/shell';
import type { PuntoVenta } from '../dominio/emisor/interfaces/punto-venta';
import type { SolicitudFactura } from './interfaces/solicitud-factura';

export const EMPRESA: EmpresaEmisora = {
  id: 'e-1', ruc: '1722039953001', razonSocial: 'COMERCIAL ANDES S.A.', nombreComercial: null, direccionMatriz: 'Quito',
  obligadoContabilidad: true, contribuyenteEspecial: false, numeroContribuyenteEspecial: null, esGranContribuyente: false,
  numeroResolucionGranContribuyente: null, agenteRetencion: null, regimenRimpe: null, ambiente: 'PRUEBAS', establecimientoDefecto: '002', puntoEmisionDefecto: '001',
};

export const TARIFAS: readonly TarifaImpuesto[] = [
  { impuestoCodigo: '2', codigoPorcentaje: '4', descripcion: 'IVA 15%', tarifa: 15, tipoTarifa: 'PORCENTAJE' },
  { impuestoCodigo: '2', codigoPorcentaje: '0', descripcion: 'IVA 0%', tarifa: 0, tipoTarifa: 'PORCENTAJE' },
];

export const ITEM: ItemVendible = {
  id: 'i-1', codigoPrincipal: 'TEC-1', codigoAuxiliar: null, descripcion: 'Teclado', precioUnitario: 10, codigoPorcentajeIva: '4',
  codigoIce: null, codigoIrbpnr: null,
};

export const CLIENTE: Cliente = {
  id: 'c-1', tipoIdentificacion: '05', identificacion: '1712345678', razonSocial: 'ANA PÉREZ', correo: 'ana@example.com', direccion: null,
};

export class EmisorEnMemoria implements LecturaEmisor {
  constructor(
    private readonly empresa: EmpresaEmisora | null = EMPRESA,
    private readonly establecimientos: readonly Establecimiento[] = [
      { id: 'est-1', codigo: '001', direccion: 'Matriz' },
      { id: 'est-2', codigo: '002', direccion: 'Sucursal norte' },
    ],
    private readonly puntos: Readonly<Record<string, readonly PuntoEmision[]>> = {
      'est-1': [{ id: 'p-1', codigo: '001', descripcion: null }],
      'est-2': [{ id: 'p-2', codigo: '003', descripcion: 'Caja 3' }, { id: 'p-3', codigo: '001', descripcion: 'Caja 1' }],
    },
  ) {}

  async obtenerEmpresa(): Promise<EmpresaEmisora | null> {
    return this.empresa;
  }

  async listarEstablecimientos(): Promise<readonly Establecimiento[]> {
    return this.establecimientos;
  }

  async listarPuntos(_empresaId: string, establecimientoId: string): Promise<readonly PuntoEmision[]> {
    return this.puntos[establecimientoId] ?? [];
  }
}

export const CODIGOS_RETENCION: readonly CodigoRetencion[] = [
  { impuestoCodigo: '2', codigo: '9', descripcion: 'Retención IVA 10%', porcentaje: 10, porcentajeMaximo: null },
  { impuestoCodigo: '2', codigo: '1', descripcion: 'Retención IVA 30%', porcentaje: 30, porcentajeMaximo: null },
  { impuestoCodigo: '1', codigo: '303', descripcion: 'Honorarios profesionales', porcentaje: 10, porcentajeMaximo: null },
  { impuestoCodigo: '1', codigo: '338', descripcion: 'Banano', porcentaje: 1, porcentajeMaximo: 2 },
];

export class CatalogosEnMemoria implements CatalogosSri {
  async listarLeyendasRimpe() {
    return [];
  }

  async listarTarifas(): Promise<readonly TarifaImpuesto[]> {
    return TARIFAS;
  }
  async listarFormasPago(): Promise<readonly OpcionCatalogo[]> {
    return [{ codigo: '01', descripcion: 'SIN UTILIZACION DEL SISTEMA FINANCIERO' }, { codigo: '19', descripcion: 'TARJETA DE CREDITO' }];
  }
  async listarTiposIdentificacion(): Promise<readonly OpcionCatalogo[]> {
    return [{ codigo: '05', descripcion: 'CEDULA' }, { codigo: '07', descripcion: 'CONSUMIDOR FINAL' }];
  }
  async listarImpuestosRetencion(): Promise<readonly OpcionCatalogo[]> {
    return [{ codigo: '1', descripcion: 'RENTA' }, { codigo: '2', descripcion: 'IVA' }];
  }
  async listarCodigosRetencion(): Promise<readonly CodigoRetencion[]> {
    return CODIGOS_RETENCION;
  }
  async listarSustentos(): Promise<readonly OpcionCatalogo[]> {
    return [{ codigo: '01', descripcion: 'Crédito tributario para declaración de IVA' }];
  }
  async listarTiposComprobante(): Promise<readonly OpcionCatalogo[]> {
    return [{ codigo: '01', descripcion: 'Factura' }, { codigo: '03', descripcion: 'Liquidación de compra' }];
  }
}

function contiene(texto: string, buscado: string): boolean {
  return texto.toLowerCase().includes(buscado.toLowerCase());
}

export class ItemsEnMemoria implements BusquedaItems {
  readonly textos: string[] = [];
  constructor(private readonly items: readonly ItemVendible[] = [ITEM]) {}
  async buscar(texto: string): Promise<readonly ItemVendible[]> {
    this.textos.push(texto);
    return this.items.filter((item) => contiene(item.descripcion, texto));
  }
}

export class RideEnMemoria implements LecturaRide {
  async obtener(): Promise<Blob> {
    return new Blob(['%PDF'], { type: 'application/pdf' });
  }
}

export class FacturasEnMemoria implements BusquedaFacturas {
  constructor(
    private readonly facturas: readonly FacturaEmitida[] = [],
    private readonly lineas: readonly LineaFacturada[] = [],
  ) {}
  async obtenerLineas(): Promise<readonly LineaFacturada[]> {
    return this.lineas;
  }
  async buscar(texto: string): Promise<readonly FacturaEmitida[]> {
    return this.facturas.filter((factura) => factura.numero.includes(texto));
  }
}

export class ClientesEnMemoria implements BusquedaClientes {
  constructor(private readonly clientes: readonly Cliente[] = [CLIENTE]) {}
  async buscar(texto: string): Promise<readonly Cliente[]> {
    return this.clientes.filter((cliente) => contiene(cliente.razonSocial, texto));
  }
}

/** Simula la API: guarda cada solicitud y, con la misma clave, responde el mismo comprobante (repetida). */
/** Doble de la emisión de cualquier comprobante (factura por defecto): guarda lo recibido y repite la respuesta si llega la misma clave. */
export class EmisionEnMemoria<S extends { readonly puntoVenta: PuntoVenta } = SolicitudFactura> implements EmisionComprobante<S> {
  readonly solicitudes: { solicitud: S; clave: string }[] = [];
  private readonly porClave = new Map<string, ComprobanteEmitido>();
  /** Errores que lanzará en las próximas llamadas, en orden. */
  readonly fallas: unknown[] = [];

  async emitir(solicitud: S, clave: string): Promise<ComprobanteEmitido> {
    this.solicitudes.push({ solicitud, clave });
    const falla = this.fallas.shift();
    if (falla) {
      throw falla;
    }
    const previo = this.porClave.get(clave);
    if (previo) {
      return { ...previo, repetida: true };
    }
    const emitido: ComprobanteEmitido = {
      id: `f-${this.porClave.size + 1}`,
      numero: `${solicitud.puntoVenta.establecimiento.codigo}-${solicitud.puntoVenta.puntoEmision.codigo}-00000000${this.porClave.size + 1}`,
      estado: 'BORRADOR',
      importeTotal: 0,
      repetida: false,
    };
    this.porClave.set(clave, emitido);
    return emitido;
  }
}

export class ShellEnMemoria implements Shell {
  readonly navegaciones: string[] = [];
  readonly migas: (readonly { label: string }[])[] = [];
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(ruta: string): void {
    this.navegaciones.push(ruta);
  }
  abrirEnModulo(modulo: string, ruta: string): void {
    this.navegaciones.push(`/${modulo}/${ruta}`);
  }
  ponerMigas(migas: readonly { label: string }[]): void {
    this.migas.push(migas);
  }
}
