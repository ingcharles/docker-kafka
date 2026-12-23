import { Injectable, inject, signal } from '@angular/core';
import { armarPaginaEnMemoria, convertirAElementosCatalogo, recorrerPaginas, type ElementoCatalogo } from '@facturacion-frontend/comun';
import { FachadaListadoPaginado, ListaCatalogo } from '@facturacion-frontend/ui';
import { validarNuevaEmpresa } from '../../dominio/empresas/empresas';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';
import { EstadoAcciones } from '../estado-acciones/estado-acciones';
import { REPOSITORIO_CATALOGOS_SRI, REPOSITORIO_EMPRESAS } from '../puertos';

const CATALOGO_AMBIENTE = 'ambiente';
const COLUMNA_VALOR = 'codigo';
const COLUMNA_TEXTO = 'descripcion';

export const AVISO_EMPRESA_CREADA = 'Empresa creada. Ya eres su administrador: da acceso al administrador del cliente en «Mi empresa → Usuarios».';

// Caso de uso "alta de empresas": solo la hace el super administrador (la API lo exige). Lo que se crea en esta visita queda
// en la lista para recordar a quién falta darle acceso.
@Injectable()
export class FachadaEmpresas extends EstadoAcciones {
  private readonly repositorio = inject(REPOSITORIO_EMPRESAS);
  private readonly catalogos = inject(REPOSITORIO_CATALOGOS_SRI);

  /** Los ambientes salen del catálogo de la base de datos. */
  readonly ambientes = new ListaCatalogo(() => this.listarAmbientes());
  private readonly creadas = signal<readonly NuevaEmpresa[]>([]);
  readonly listado = new FachadaListadoPaginado<NuevaEmpresa>(async (consulta) => armarPaginaEnMemoria(this.creadas(), consulta));

  async crear(datos: NuevaEmpresa): Promise<boolean> {
    const errores = validarNuevaEmpresa(datos);
    if (errores.length > 0) {
      return this.fallar(errores);
    }
    const creada = await this.ejecutar(AVISO_EMPRESA_CREADA, () => this.repositorio.crear(datos));
    if (creada) {
      this.creadas.update((actuales) => [datos, ...actuales]);
      await this.listado.cargar();
      this.shell.avisarEmpresaCreada(datos.ruc);
    }
    return creada;
  }

  private async listarAmbientes(): Promise<readonly ElementoCatalogo[]> {
    const filas = await recorrerPaginas((consulta) => this.catalogos.listarFilas(CATALOGO_AMBIENTE, consulta, { activo: true }));
    return convertirAElementosCatalogo(filas, COLUMNA_VALOR, COLUMNA_TEXTO);
  }
}
