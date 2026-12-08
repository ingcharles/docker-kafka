import { describe, expect, it } from 'vitest';
import { ICONOS, ICONO_POR_DEFECTO } from './iconos';

const NOMBRES_DEL_MENU_EN_LA_BASE = [
  'usuario', 'empresa', 'inventario', 'clientes', 'factura', 'buscar', 'reportes', 'correo', 'sri', 'catalogo', 'permisos', 'llave',
];

describe('catalogo de iconos', () => {
  it('deberia incluir todos los iconos que la base de datos asigna a modulos y opciones del menu', () => {
    for (const nombre of NOMBRES_DEL_MENU_EN_LA_BASE) {
      expect(Object.keys(ICONOS), nombre).toContain(nombre);
    }
  });

  it('deberia tener un icono de respaldo y trazos en cada icono', () => {
    expect(Object.keys(ICONOS)).toContain(ICONO_POR_DEFECTO);
    for (const [nombre, trazos] of Object.entries(ICONOS)) {
      expect(trazos.length, nombre).toBeGreaterThan(0);
    }
  });
});
