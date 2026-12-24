import { describe, expect, it, vi } from 'vitest';
import { EstadoAccionesBase } from './estado-acciones-base';
import type { ShellAcciones } from './interfaces/shell-acciones';

class Acciones extends EstadoAccionesBase<ShellAcciones> {
  constructor(shell: ShellAcciones) {
    super(shell, 'inventario:write');
  }

  probar(accion: () => Promise<void>): Promise<boolean> {
    return this.ejecutar('Guardado.', accion);
  }

  rechazar(errores: readonly string[]): false {
    return this.fallar(errores);
  }
}

function crear(permisos: readonly string[] | null = ['inventario:write']) {
  const shell: ShellAcciones = { obtenerPermisos: () => Promise.resolve(permisos), ponerMigas: vi.fn() };
  return { shell, acciones: new Acciones(shell) };
}

describe('EstadoAccionesBase', () => {
  it('deberia permitir escribir solo con el permiso del módulo', async () => {
    const conPermiso = crear().acciones;
    const sinSesion = crear(null).acciones;
    const otroPermiso = crear(['ventas:write']).acciones;

    await Promise.all([conPermiso.cargarPermisos(), sinSesion.cargarPermisos(), otroPermiso.cargarPermisos()]);

    expect(conPermiso.puedeEscribir()).toBe(true);
    expect(sinSesion.puedeEscribir()).toBe(false);
    expect(otroPermiso.puedeEscribir()).toBe(false);
  });

  it('deberia dejar el aviso o el error de la acción y liberar la pantalla', async () => {
    const { acciones } = crear();

    expect(await acciones.probar(() => Promise.resolve())).toBe(true);
    expect(acciones.aviso()).toBe('Guardado.');

    expect(await acciones.probar(() => Promise.reject(new Error('sin red')))).toBe(false);
    expect(acciones.aviso()).toBeUndefined();
    expect(acciones.errorAccion()).toBeTruthy();
    expect(acciones.ocupado()).toBe(false);

    expect(acciones.rechazar(['Falta el nombre.', 'Falta el código.'])).toBe(false);
    expect(acciones.errorAccion()).toBe('Falta el nombre. Falta el código.');
  });

  it('deberia poner y quitar las migas', () => {
    const { shell, acciones } = crear();

    acciones.mostrarMigas('Bodegas');
    acciones.mostrarMigas(null);

    expect(shell.ponerMigas).toHaveBeenNthCalledWith(1, [{ label: 'Bodegas' }]);
    expect(shell.ponerMigas).toHaveBeenNthCalledWith(2, []);
  });
});
