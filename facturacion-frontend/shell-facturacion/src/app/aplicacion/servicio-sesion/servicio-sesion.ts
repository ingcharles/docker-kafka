import { Injectable, inject } from '@angular/core';
import { estaVencido, obtenerVencimiento } from '../../dominio/jwt/jwt';
import { resolverPermisos } from '../../dominio/sesion/sesion';
import type { AltaSegundoFactor } from '../../dominio/sesion/interfaces/alta-segundo-factor';
import type { DesafioAcceso } from '../../dominio/sesion/interfaces/desafio-acceso';
import type { PaginaEmpresas } from '../../dominio/sesion/interfaces/pagina-empresas';
import type { Sesion } from '../../dominio/sesion/interfaces/sesion';
import type { SesionSegundoFactor } from '../../dominio/sesion/interfaces/sesion-segundo-factor';
import { ALMACEN_TOKEN, CLIENTE_AUTENTICACION, CONFIGURACION_SHELL, ErrorAutenticacion } from '../puertos';

/** setTimeout admite como máximo ~24,8 días. */
const MAXIMO_TEMPORIZADOR_MS = 2_000_000_000;

// Caso de uso de la sesión: iniciar, restaurar al recargar, cerrar y vigilar el vencimiento.
// Depende solo de puertos (no de fetch ni de sessionStorage).
@Injectable({ providedIn: 'root' })
export class ServicioSesion {
  private readonly cliente = inject(CLIENTE_AUTENTICACION);
  private readonly almacen = inject(ALMACEN_TOKEN);
  private readonly configuracion = inject(CONFIGURACION_SHELL);

  async iniciarSesion(usuario: string, clave: string): Promise<Sesion | DesafioAcceso> {
    const resultado = await this.cliente.iniciarSesion(usuario, clave);
    return typeof resultado === 'string' ? this.abrirSesion(resultado) : resultado;
  }

  prepararSegundoFactor(desafio: string): Promise<AltaSegundoFactor> {
    return this.cliente.prepararSegundoFactor(desafio);
  }

  /** No abre la sesión: al configurar el segundo factor antes hay que mostrar los códigos de recuperación. */
  verificarSegundoFactor(desafio: string, codigo: string): Promise<SesionSegundoFactor> {
    return this.cliente.verificarSegundoFactor(desafio, codigo);
  }

  async listarEmpresas(pagina: number): Promise<PaginaEmpresas> {
    const token = this.almacen.leer();
    return token ? this.cliente.listarEmpresas(token, pagina) : { empresas: [], hayMas: false };
  }

  async abrirSesion(token: string): Promise<Sesion> {
    const sesion = await this.armarSesion(token);
    this.almacen.guardar(token);
    return sesion;
  }

  /** Al recargar la página recupera la sesión si el token sigue vigente; si la API lo rechaza, lo borra. */
  async restaurarSesion(ahora: number = Date.now()): Promise<Sesion | null> {
    const token = this.almacen.leer();
    if (!token) {
      return null;
    }
    if (estaVencido(token, ahora)) {
      this.almacen.borrar();
      return null;
    }
    try {
      return await this.armarSesion(token);
    } catch (error) {
      if (error instanceof ErrorAutenticacion) {
        this.almacen.borrar();
      }
      return null;
    }
  }

  cerrarSesion(): void {
    this.almacen.borrar();
  }

  obtenerToken(): string | null {
    return this.almacen.leer();
  }

  /** Programa `alVencer` para cuando venza el token. Devuelve la función que lo cancela. */
  vigilarVencimiento(alVencer: () => void, ahora: number = Date.now()): () => void {
    const token = this.almacen.leer();
    const vence = token ? obtenerVencimiento(token) : null;
    if (vence === null) {
      return () => undefined;
    }
    const id = setTimeout(alVencer, Math.min(Math.max(vence - ahora, 0), MAXIMO_TEMPORIZADOR_MS));
    return () => clearTimeout(id);
  }

  private async armarSesion(token: string): Promise<Sesion> {
    const perfil = await this.cliente.obtenerPerfil(token);
    return {
      token,
      usuario: perfil.usuario,
      permisos: resolverPermisos(perfil, this.configuracion.permisosPorRol),
      empresas: perfil.empresas,
      paginasEmpresas: 1,
      hayMasEmpresas: perfil.hayMasEmpresas,
      debeCambiarContrasena: perfil.debeCambiarContrasena,
    };
  }
}
