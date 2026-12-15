export interface Bodega {
  readonly id: string;
  readonly ruc: string;
  readonly codigo: string;
  readonly nombre: string;
  readonly direccion: string | null;
  readonly esPrincipal: boolean;
  readonly activa: boolean;
  readonly creadoEn: string;
  readonly actualizadoEn: string;
}
