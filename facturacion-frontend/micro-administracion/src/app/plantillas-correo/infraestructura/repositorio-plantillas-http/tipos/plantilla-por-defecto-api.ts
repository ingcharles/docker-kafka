import type { DatosPlantilla } from '../../../dominio/plantilla/interfaces/datos-plantilla';

/** Cuerpo de la plantilla por defecto: la API no manda `activa`. */
export type PlantillaPorDefectoApi = Omit<DatosPlantilla, 'activa'>;
