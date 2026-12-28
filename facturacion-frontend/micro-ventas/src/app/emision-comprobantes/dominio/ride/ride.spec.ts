import { ErrorApi } from '@facturacion-frontend/comun';
import { AVISO_RIDE_PENDIENTE, describirErrorRide, esRidePendiente } from './ride';

describe('RIDE recien emitido', () => {
  it('deberia avisar que falta la autorizacion cuando no hay RIDE', () => {
    const error = new ErrorApi(404, undefined, 'No encontrado');

    expect(esRidePendiente(error)).toBe(true);
    expect(describirErrorRide(error)).toBe(AVISO_RIDE_PENDIENTE);
  });

  it('deberia mostrar el error cuando es otra falla', () => {
    const error = new ErrorApi(500, 'GEN-500', 'Fallo del servidor');

    expect(esRidePendiente(error)).toBe(false);
    expect(describirErrorRide(error)).toContain('Fallo del servidor');
  });
});
