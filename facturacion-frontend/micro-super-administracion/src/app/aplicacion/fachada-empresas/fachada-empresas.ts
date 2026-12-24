import { Injectable, inject } from '@angular/core';
import { convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { validarNuevaEmpresa } from '../../dominio/empresas/empresas';
import type { EmpresaRegistrada } from '../../dominio/empresas/interfaces/empresa-registrada';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS } from '../puertos';

const CATALOGO_AMBIENTE = 'ambiente';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

export const AVISO_EMPRESA_ACTUALIZADA = 'Empresa actualizada.';
export const AVISO_EMPRESA_CREADA = 'Empresa creada. Ya eres su administrador: da acceso al administrador del cliente en «Mi empresa → Usuarios».';

// Caso de uso "empresas de la plataforma": verlas todas, dar de alta y editar. Solo el super administrador (la API lo exige).
@Injectable()
export class FachadaEmpresas extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_EMPRESAS);
  private readonly catalogos = inject(REPOSITORIO_CATALOGOS_SRI);

  /** Los ambientes salen del catálogo de la base de datos. */
  readonly ambientes = new ListaCatalogo(() => this.listarAmbientes());
  readonly listado = new FachadaListadoPaginado<EmpresaRegistrada>((consulta) => this.repositorio.listar(consulta));

  async crear(datos: NuevaEmpresa): Promise<boolean> {
    const errores = validarNuevaEmpresa(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    const creada = await this.ejecutar(AVISO_EMPRESA_CREADA, () => this.repositorio.crear(datos));
    if (creada) {
      await this.listado.cargar();
      this.shell.avisarEmpresaCreada(datos.ruc);
    }
    return creada;
  }

  async actualizar(empresa: EmpresaRegistrada): Promise<boolean> {
    const errores = validarNuevaEmpresa(empresa);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    const actualizada = await this.ejecutar(AVISO_EMPRESA_ACTUALIZADA, () => this.repositorio.actualizar(empresa));
    if (actualizada) {
      await this.listado.cargar();
    }
    return actualizada;
  }

  private async listarAmbientes(): Promise<readonly ElementoCatalogo[]> {
    const filas = await recorrerPaginas((consulta) => this.catalogos.listarFilas(CATALOGO_AMBIENTE, consulta, { activo: true }));
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
