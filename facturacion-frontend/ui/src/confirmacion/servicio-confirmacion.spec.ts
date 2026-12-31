import { describe, expect, it } from 'vitest';
import { ServicioConfirmacion } from './servicio-confirmacion';

describe('ServicioConfirmacion', () => {
  it('deberia abrir la solicitud con los textos por defecto y resolver true al aceptar', async () => {
    const servicio = new ServicioConfirmacion();
    const respuesta = servicio.confirmar({ mensaje: '¿Salir de esta empresa?' });

    expect(servicio.solicitud()).toMatchObject({ mensaje: '¿Salir de esta empresa?', titulo: 'Confirmar', etiquetaConfirmar: 'Aceptar', peligro: false, arrastrable: true });
    servicio.responder(true);

    expect(await respuesta).toBe(true);
    expect(servicio.solicitud()).toBeNull();
  });

  it('deberia resolver false al cancelar y respetar los textos indicados', async () => {
    const servicio = new ServicioConfirmacion();
    const respuesta = servicio.confirmar({ mensaje: 'x', titulo: 'Salir', etiquetaConfirmar: 'Salir', peligro: true });

    expect(servicio.solicitud()).toMatchObject({ titulo: 'Salir', etiquetaConfirmar: 'Salir', peligro: true });
    servicio.responder(false);

    expect(await respuesta).toBe(false);
  });

  it('deberia permitir fijar el dialogo para que no se arrastre', () => {
    const servicio = new ServicioConfirmacion();

    void servicio.confirmar({ mensaje: 'x', arrastrable: false });

    expect(servicio.solicitud()).toMatchObject({ arrastrable: false });
  });

  it('deberia cancelar la confirmacion anterior cuando llega una nueva', async () => {
    const servicio = new ServicioConfirmacion();
    const primera = servicio.confirmar({ mensaje: 'uno' });
    const segunda = servicio.confirmar({ mensaje: 'dos' });

    expect(await primera).toBe(false);
    expect(servicio.solicitud()?.mensaje).toBe('dos');
    servicio.responder(true);
    expect(await segunda).toBe(true);
  });

  it('deberia ignorar una respuesta cuando no hay solicitud abierta', () => {
    expect(() => new ServicioConfirmacion().responder(true)).not.toThrow();
  });
});
