/** Bodega nueva o con cambios. El código solo se envía al crear; `esPrincipal` en true la hace la principal de la empresa. */
export interface DatosBodega {
  readonly codigo: string;
  readonly nombre: string;
  readonly direccion: string;
  readonly activa: boolean;
  readonly esPrincipal: boolean;
}
