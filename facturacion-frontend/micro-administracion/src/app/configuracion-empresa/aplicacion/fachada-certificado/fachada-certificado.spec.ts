import { TestBed } from '@angular/core/testing';
import { ERROR_SIN_ARCHIVO, ERROR_SIN_CLAVE, ERROR_TIPO_LOGO } from '../../dominio/certificado/certificado';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { EmpresaActiva } from '../empresa-activa/empresa-activa';
import { RepositorioCertificadoEnMemoria, RepositorioEmpresaEnMemoria, ShellEnMemoria } from '../dobles-en-memoria';
import { REPOSITORIO_CERTIFICADO, REPOSITORIO_EMPRESA, SHELL } from '../puertos';
import {
  AVISO_CERTIFICADO_REVOCADO, AVISO_CERTIFICADO_SUBIDO, AVISO_LOGO_BORRADO, AVISO_LOGO_SUBIDO, ERROR_SIN_EMPRESA, FachadaCertificado,
} from './fachada-certificado';

const EMPRESA = { id: 'emp-1', ruc: '1710034065001', tieneLogo: false } as Empresa;
const EMPRESA_CON_LOGO = { ...EMPRESA, tieneLogo: true, logoTipo: 'image/png', logoTamano: 2048 } as Empresa;
const P12 = new File(['x'], 'firma.p12', { type: 'application/x-pkcs12' });
const PNG = new File(['x'], 'logo.png', { type: 'image/png' });

function crear(empresa: Empresa | null = EMPRESA) {
  const empresas = new RepositorioEmpresaEnMemoria(empresa);
  const repositorio = new RepositorioCertificadoEnMemoria(null, empresas);
  const shell = new ShellEnMemoria(['configuracion-empresa:*']);
  TestBed.configureTestingModule({
    providers: [
      FachadaCertificado,
      EmpresaActiva,
      { provide: REPOSITORIO_EMPRESA, useValue: empresas },
      { provide: REPOSITORIO_CERTIFICADO, useValue: repositorio },
      { provide: SHELL, useValue: shell },
    ],
  });
  return { fachada: TestBed.inject(FachadaCertificado), repositorio, shell };
}

describe('FachadaCertificado', () => {
  it('deberia cargar sin certificado ni logo', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(fachada.certificado()).toBeNull();
    expect(fachada.logo()).toBeNull();
    expect(fachada.errorCarga()).toBeUndefined();
  });

  it('deberia describir el logo guardado con los datos de la empresa', async () => {
    const { fachada } = crear(EMPRESA_CON_LOGO);

    await fachada.cargar();

    expect(fachada.logo()).toEqual({ tipo: 'image/png', tamano: 2048 });
  });

  it('deberia avisar si no hay empresa activa', async () => {
    const { fachada } = crear(null);
    await fachada.cargar();
    expect(fachada.errorCarga()).toBe(ERROR_SIN_EMPRESA);
  });

  it('deberia subir el certificado y mostrarlo', async () => {
    const { fachada, repositorio } = crear();
    await fachada.cargar();

    expect(await fachada.subirCertificado(P12, 'clave')).toBe(true);

    expect(fachada.aviso()).toBe(AVISO_CERTIFICADO_SUBIDO);
    expect(repositorio.subidas).toEqual([{ archivo: 'firma.p12', contrasena: 'clave' }]);
    expect(fachada.certificado()?.estado).toBe('ACTIVO');
  });

  it('deberia rechazar un certificado sin archivo o sin contraseña', async () => {
    const { fachada, repositorio } = crear();
    await fachada.cargar();
    expect(await fachada.subirCertificado(null, 'clave')).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_ARCHIVO);
    expect(await fachada.subirCertificado(P12, '')).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_SIN_CLAVE);
    expect(repositorio.subidas).toEqual([]);
  });

  it('deberia revocar el certificado', async () => {
    const { fachada, repositorio } = crear();
    await fachada.cargar();
    await fachada.subirCertificado(P12, 'clave');

    expect(await fachada.revocarCertificado()).toBe(true);

    expect(fachada.aviso()).toBe(AVISO_CERTIFICADO_REVOCADO);
    expect(repositorio.revocaciones).toBe(1);
    expect(fachada.certificado()).toBeNull();
  });

  it('deberia subir y borrar el logo', async () => {
    const { fachada, shell } = crear();
    await fachada.cargar();

    expect(await fachada.subirLogo(PNG)).toBe(true);
    expect(fachada.aviso()).toBe(AVISO_LOGO_SUBIDO);
    expect(fachada.logo()?.tipo).toBe('image/png');

    expect(await fachada.borrarLogo()).toBe(true);
    expect(shell.avisosDeApariencia).toBe(2);
    expect(fachada.aviso()).toBe(AVISO_LOGO_BORRADO);
    expect(fachada.logo()).toBeNull();
  });

  it('deberia rechazar un logo que no es PNG ni JPEG', async () => {
    const { fachada } = crear();
    await fachada.cargar();
    expect(await fachada.subirLogo(new File(['x'], 'logo.gif', { type: 'image/gif' }))).toBe(false);
    expect(fachada.errorAccion()).toBe(ERROR_TIPO_LOGO);
    expect(await fachada.subirLogo(null)).toBe(false);
  });
});
