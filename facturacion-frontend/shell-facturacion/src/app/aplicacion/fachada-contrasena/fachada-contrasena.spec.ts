import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { RECUPERACION_CONTRASENA } from '../puertos';
import { AVISO_CONTRASENA_DEFINIDA, ERROR_CONTRASENAS_DISTINTAS, FachadaContrasena } from './fachada-contrasena';

function crear() {
  const llamadas: string[] = [];
  TestBed.configureTestingModule({
    providers: [
      FachadaContrasena,
      {
        provide: RECUPERACION_CONTRASENA,
        useValue: {
          solicitar: async (correo: string) => void llamadas.push(correo),
          restablecer: async (token: string) => void llamadas.push(token),
          cambiar: async (token: string) => void llamadas.push(token),
        },
      },
    ],
  });
  return { fachada: TestBed.inject(FachadaContrasena), llamadas };
}

describe('FachadaContrasena', () => {
  it('deberia no llamar a la API si las contrasenas no coinciden', async () => {
    const { fachada, llamadas } = crear();
    await fachada.restablecer('tok', 'clave-larga-1', 'clave-larga-2');
    expect(llamadas).toEqual([]);
    expect(fachada.error()).toBe(ERROR_CONTRASENAS_DISTINTAS);
  });

  it('deberia no aceptar el correo como contrasena nueva', async () => {
    const { fachada, llamadas } = crear();
    expect(await fachada.cambiar({ token: 't', correo: 'ana@mail.com' }, 'ana@mail.com', 'ANA@mail.com', 'ANA@mail.com')).toBe(false);
    expect(llamadas).toEqual([]);
  });

  it('deberia cambiar la contrasena con la sesion', async () => {
    const { fachada, llamadas } = crear();
    expect(await fachada.cambiar({ token: 't', correo: 'ana@mail.com' }, 'ana@mail.com', 'clave-larga-1', 'clave-larga-1')).toBe(true);
    expect(llamadas).toEqual(['t']);
  });

  it('deberia definir la contrasena con el token', async () => {
    const { fachada, llamadas } = crear();
    await fachada.restablecer('tok', 'clave-larga-1', 'clave-larga-1');
    expect(llamadas).toEqual(['tok']);
    expect(fachada.aviso()).toBe(AVISO_CONTRASENA_DEFINIDA);
  });
});
