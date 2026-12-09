// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad.
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type {
  DatosAnulacion, DetalleComprobante, EtapaXml, FiltrosComprobantes, ResumenComprobante,
} from '../dominio/comprobante/comprobante';
import type { Historial } from '../dominio/historial/historial';

/** Comprobantes de la empresa activa (comprobantes-service). obtener devuelve null si no existe. */
export interface LecturaComprobantes {
  listar(consulta: ConsultaPagina, filtros: FiltrosComprobantes): Promise<Pagina<ResumenComprobante>>;
  obtener(id: string): Promise<DetalleComprobante | null>;
}

/** Saga, envío al SRI y correo de un comprobante; lo que un servicio aún no tiene llega como null. */
export interface LecturaHistorial {
  obtener(comprobanteId: string): Promise<Historial>;
}

/** Un archivo que devolvió la API, listo para entregar al navegador. */
export interface Archivo {
  readonly nombre: string;
  readonly tipo: string;
  readonly contenido: Blob;
}

export interface DescargaComprobantes {
  descargarXml(id: string, etapa: EtapaXml): Promise<Archivo>;
  descargarRide(id: string): Promise<Archivo>;
}

/** Acciones sobre un comprobante ya emitido; cada una la valida su servicio (estado, rol, límites). */
export interface AccionesComprobante {
  /** Vuelve a enviar el RIDE y el XML al correo del comprador: envía un correo real. */
  reenviarCorreo(id: string): Promise<void>;
  /** Registra la anulación hecha en el portal del SRI (solo ADMIN). */
  anular(id: string, datos: DatosAnulacion): Promise<void>;
  /** El orquestador vuelve a mandar el último paso de una saga detenida. */
  reintentar(id: string): Promise<void>;
  /** sri-conector vuelve a consultar la autorización de un envío que agotó sus intentos. */
  reabrirConsulta(id: string): Promise<void>;
}

/** Los tipos de comprobante del catálogo de la base de datos (valor = clave que entiende el servicio, texto = su nombre). */
export interface CatalogoTiposComprobante {
  listar(): Promise<readonly ElementoCatalogo[]>;
}

export const CATALOGO_TIPOS_COMPROBANTE = new InjectionToken<CatalogoTiposComprobante>('CatalogoTiposComprobante');
export const LECTURA_COMPROBANTES = new InjectionToken<LecturaComprobantes>('LecturaComprobantes');
export const LECTURA_HISTORIAL = new InjectionToken<LecturaHistorial>('LecturaHistorial');
export const DESCARGA_COMPROBANTES = new InjectionToken<DescargaComprobantes>('DescargaComprobantes');
export const ACCIONES_COMPROBANTE = new InjectionToken<AccionesComprobante>('AccionesComprobante');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
