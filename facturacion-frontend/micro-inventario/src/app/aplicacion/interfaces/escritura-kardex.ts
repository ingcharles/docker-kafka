import type { DatosAjuste } from '../../dominio/kardex/interfaces/datos-ajuste';
import type { DatosEntrada } from '../../dominio/kardex/interfaces/datos-entrada';

export interface EscrituraKardex {
  registrarEntrada(itemId: string, datos: DatosEntrada): Promise<void>;
  registrarAjuste(itemId: string, datos: DatosAjuste): Promise<void>;
}
