import type { NombreIcono } from '../icono/tipos/nombre-icono';
import type { TipoAlerta } from './tipos/tipo-alerta';

// Cómo se presenta cada nivel: el icono (para no depender solo del color) y cómo lo anuncia un lector de pantalla.
// Solo el error interrumpe (`alert`); los demás se anuncian sin cortar (`status`).
export const ASPECTO_ALERTA: Readonly<Record<TipoAlerta, { icono: NombreIcono; rol: 'alert' | 'status'; nombre: string }>> = {
  error: { icono: 'error', rol: 'alert', nombre: 'Error' },
  advertencia: { icono: 'advertencia', rol: 'status', nombre: 'Advertencia' },
  informacion: { icono: 'informacion', rol: 'status', nombre: 'Información' },
  exito: { icono: 'exito', rol: 'status', nombre: 'Listo' },
};
