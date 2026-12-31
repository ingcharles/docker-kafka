import { Injectable, inject, signal } from '@angular/core';
import { obtenerMensajeDeError } from '@facturacion-frontend/comun';
import { validarCertificado, validarLogo } from '../../dominio/certificado/certificado';
import type { Certificado } from '../../dominio/certificado/interfaces/certificado';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';
import { EmpresaActiva } from '../empresa-activa/empresa-activa';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_CERTIFICADO, SHELL } from '../puertos';
import type { InfoLogo } from '../interfaces/info-logo';

export const AVISO_CERTIFICADO_SUBIDO = 'Certificado guardado. El anterior quedó revocado.';
export const AVISO_CERTIFICADO_REVOCADO = 'Certificado revocado. No se podrán firmar comprobantes hasta subir otro.';
export const AVISO_LOGO_SUBIDO = 'Logo guardado. Ya se ve en el banner y saldrá en los RIDE que se autoricen desde ahora.';
export const AVISO_LOGO_BORRADO = 'Logo borrado.';
export const ERROR_SIN_EMPRESA = 'No hay una empresa activa. Elige una en la barra superior.';

// Caso de uso "certificado y logo": la firma electrónica de la empresa y la imagen que sale en el RIDE y en el banner.
@Injectable()
export class FachadaCertificado extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_CERTIFICADO);
  private readonly activa = inject(EmpresaActiva);
  private readonly avisos = inject(SHELL);
  private empresaId = '';

  readonly certificado = signal<Certificado | null>(null);
  readonly logo = signal<InfoLogo | null>(null);
  readonly cargando = signal(false);
  readonly errorCarga = signal<string | undefined>(undefined);

  async cargar(): Promise<void> {
    this.cargando.set(true);
    this.errorCarga.set(undefined);
    try {
      // `renovar`: el logo pudo cambiar desde otra pantalla o sesión.
      const empresa = await this.activa.renovar();
      if (!empresa) {
        this.errorCarga.set(ERROR_SIN_EMPRESA);
        return;
      }
      this.empresaId = empresa.id;
      await this.leerCertificado();
      this.mostrarLogo(empresa);
    } catch (error) {
      this.errorCarga.set(obtenerMensajeDeError(error));
    } finally {
      this.cargando.set(false);
    }
  }

  async subirCertificado(archivo: File | null, contrasena: string): Promise<boolean> {
    const errores = validarCertificado(archivo ? { nombre: archivo.name, tamano: archivo.size, tipo: archivo.type } : null, contrasena);
    if (!archivo || errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_CERTIFICADO_SUBIDO, async () => {
      await this.repositorio.subir(this.empresaId, archivo, contrasena);
      await this.leerCertificado();
    });
  }

  revocarCertificado(): Promise<boolean> {
    return this.ejecutar(AVISO_CERTIFICADO_REVOCADO, async () => {
      await this.repositorio.revocar(this.empresaId);
      await this.leerCertificado();
    });
  }

  async subirLogo(archivo: File | null): Promise<boolean> {
    const errores = validarLogo(archivo ? { nombre: archivo.name, tamano: archivo.size, tipo: archivo.type } : null);
    if (!archivo || errores.length > 0) {
      return this.fallar(errores);
    }
    return this.ejecutar(AVISO_LOGO_SUBIDO, async () => {
      await this.repositorio.subirLogo(this.empresaId, archivo);
      this.mostrarLogo(await this.activa.renovar());
      this.avisos.avisarAparienciaCambiada();
    });
  }

  borrarLogo(): Promise<boolean> {
    return this.ejecutar(AVISO_LOGO_BORRADO, async () => {
      await this.repositorio.eliminarLogo(this.empresaId);
      this.logo.set(null);
      this.avisos.avisarAparienciaCambiada();
    });
  }

  private mostrarLogo(empresa: Empresa | null): void {
    this.logo.set(empresa?.tieneLogo ? { tipo: empresa.logoTipo ?? '', tamano: empresa.logoTamano ?? 0 } : null);
  }

  private async leerCertificado(): Promise<void> {
    this.certificado.set(await this.repositorio.obtener(this.empresaId));
  }
}
