import type { Empresa } from '../interfaces/empresa';

/** Lo que el usuario puede cambiar: el RUC no se cambia. */
export type DatosEmpresa = Omit<Empresa, 'id' | 'ruc' | 'tieneLogo' | 'logoTipo' | 'logoTamano'>;
