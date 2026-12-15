import type { TipoCredencial } from './tipo-credencial';

/** Decide el tipo de credencial de cada petición según su URL (para un micro que habla con identidad y con APIs de negocio). */
export type ElegirCredencial = (url: string) => TipoCredencial | Promise<TipoCredencial>;
