import { describe, expect, it, vi } from 'vitest';
import { EdicionFila } from './edicion-fila';

describe('EdicionFila', () => {
  it('deberia deshacer al cancelar y cerrar la edicion', () => {
    const edicion = new EdicionFila();
    const quitar = vi.fn();
    edicion.abrirNueva(3, quitar);
    expect(edicion.esNueva()).toBe(true);
    edicion.cancelar();
    expect(quitar).toHaveBeenCalledOnce();
    expect(edicion.clave()).toBeNull();
  });

  it('deberia cerrar sin deshacer al aceptar', () => {
    const edicion = new EdicionFila();
    const restaurar = vi.fn();
    edicion.abrirExistente(1, restaurar);
    edicion.aceptar();
    expect(restaurar).not.toHaveBeenCalled();
    expect(edicion.clave()).toBeNull();
  });
});
