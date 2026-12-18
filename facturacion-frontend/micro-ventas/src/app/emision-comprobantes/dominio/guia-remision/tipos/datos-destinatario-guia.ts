import type { DestinatarioGuia } from '../interfaces/destinatario-guia';

/** Lo que se escribe del destinatario; sus detalles se editan por separado. */
export type DatosDestinatarioGuia = Omit<DestinatarioGuia, 'detalles'>;
