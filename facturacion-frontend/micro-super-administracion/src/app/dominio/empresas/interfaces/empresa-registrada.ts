import type { NuevaEmpresa } from './nueva-empresa';

/**
 * Una empresa ya registrada. La API reemplaza todos sus datos al actualizarla, así que se conservan también los que esta
 * pantalla no muestra (los completa su administrador en «Mi empresa»).
 */
export interface EmpresaRegistrada extends NuevaEmpresa {
  readonly id: string;
  readonly activo: boolean;
  readonly contribuyenteEspecial: boolean;
  readonly numeroContribuyenteEspecial: string | null;
  readonly esGranContribuyente: boolean;
  readonly numeroResolucionGranContribuyente: string | null;
  readonly agenteRetencion: string | null;
  readonly regimenRimpe: string | null;
  readonly establecimientoDefecto: string | null;
  readonly puntoEmisionDefecto: string | null;
}
