import { describe, expect, it } from 'vitest';
import { puede } from './permisos';

describe('puede', () => {
  it('deberia permitir si no se exige permiso', () => {
    expect(puede([], undefined)).toBe(true);
  });

  it('deberia aceptar el permiso exacto', () => {
    expect(puede(['ventas:read'], 'ventas:read')).toBe(true);
    expect(puede(['ventas:read'], 'ventas:write')).toBe(false);
  });

  it('deberia aceptar el comodin del modulo sin tocar otros modulos', () => {
    expect(puede(['ventas:*'], 'ventas:write')).toBe(true);
    expect(puede(['ventas:*'], 'compras:read')).toBe(false);
  });

  it('deberia aceptar el comodin total', () => {
    expect(puede(['*'], 'lo-que-sea:write')).toBe(true);
  });
});
