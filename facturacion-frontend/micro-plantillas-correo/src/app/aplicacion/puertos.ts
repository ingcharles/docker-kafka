// Puertos del micro: lo que la aplicación necesita del exterior. Las implementaciones están en infraestructura
// y se conectan en app.config.ts. Puertos pequeños, uno por necesidad (segregación de interfaces).
import { InjectionToken } from '@angular/core';
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type {
  DatosPlantilla, Plantilla, TipoPlantilla, VariablePlantilla, VersionPlantilla, VistaPrevia,
} from '../dominio/plantilla/plantilla';

/** Consulta de las plantillas de la empresa activa (la del token: nunca se indica otro RUC). */
export interface LecturaPlantillas {
  listar(consulta: ConsultaPagina): Promise<Pagina<Plantilla>>;
  /** La plantilla propia del tipo, o null si la empresa no tiene (el correo sale con la de por defecto). */
  obtener(tipo: TipoPlantilla): Promise<Plantilla | null>;
  obtenerPorDefecto(tipo: TipoPlantilla): Promise<DatosPlantilla>;
  listarHistorial(tipo: TipoPlantilla, consulta: ConsultaPagina): Promise<Pagina<VersionPlantilla>>;
  /** Lista fija de variables: no se pagina. */
  listarVariables(): Promise<readonly VariablePlantilla[]>;
}

/** Cambios sobre las plantillas (la API exige rol ADMIN) y la vista previa, que no guarda nada. */
export interface EscrituraPlantillas {
  armarVistaPrevia(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<VistaPrevia>;
  guardar(tipo: TipoPlantilla, datos: DatosPlantilla): Promise<void>;
  eliminar(tipo: TipoPlantilla): Promise<void>;
}

/** Los tipos de comprobante del catálogo de la base de datos (valor = clave que entiende el servicio, texto = su nombre). */
export interface CatalogoTiposComprobante {
  listar(): Promise<readonly ElementoCatalogo[]>;
}

export const CATALOGO_TIPOS_COMPROBANTE = new InjectionToken<CatalogoTiposComprobante>('CatalogoTiposComprobante');
export const LECTURA_PLANTILLAS = new InjectionToken<LecturaPlantillas>('LecturaPlantillas');
export const ESCRITURA_PLANTILLAS = new InjectionToken<EscrituraPlantillas>('EscrituraPlantillas');

/** Lo que el micro pide al shell. Fuera del shell (npm run dev:solo) responde vacío. */
export interface Shell {
  obtenerPermisos(): Promise<readonly string[] | null>;
  navegar(ruta: string): void;
  ponerMigas(migas: readonly { label: string; href?: string }[]): void;
}

export const SHELL = new InjectionToken<Shell>('Shell');
