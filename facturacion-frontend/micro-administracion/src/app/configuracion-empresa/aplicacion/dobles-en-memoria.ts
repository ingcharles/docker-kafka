// Dobles en memoria de los puertos, SOLO para pruebas (no los importa la app). Cumplen el mismo contrato:
// cortan por página y límite como lo hace el servidor.
import type { CatalogoTiposEstablecimiento } from './interfaces/catalogo-tipos-establecimiento';
import type { ConsultaPagina, ElementoCatalogo, Pagina } from '@facturacion-frontend/comun';
import type { Certificado } from '../dominio/certificado/interfaces/certificado';
import type { DatosEmpresa } from '../dominio/empresa/tipos/datos-empresa';
import type { Empresa } from '../dominio/empresa/interfaces/empresa';
import type { ColoresEmpresa } from '../dominio/empresa/interfaces/colores-empresa';
import type { DatosEstablecimiento } from '../dominio/establecimiento/interfaces/datos-establecimiento';
import type { DatosPuntoEmision } from '../dominio/establecimiento/interfaces/datos-punto-emision';
import type { Establecimiento } from '../dominio/establecimiento/interfaces/establecimiento';
import type { PuntoEmision } from '../dominio/establecimiento/interfaces/punto-emision';
import type { CatalogoAmbientes } from './interfaces/catalogo-ambientes';
import type { CatalogoRegimenesRimpe } from './interfaces/catalogo-regimenes-rimpe';
import type { InfoLogo } from './interfaces/info-logo';
import type { RepositorioCertificado } from './interfaces/repositorio-certificado';
import type { RepositorioEmpresa } from './interfaces/repositorio-empresa';
import type { RepositorioEstablecimientos } from './interfaces/repositorio-establecimientos';
import type { Shell } from './interfaces/shell';
import type { RepositorioMiPlan } from './interfaces/repositorio-mi-plan';
import type { PlanVigente } from '../dominio/plan/interfaces/plan-vigente';

function cortar<T>(todas: readonly T[], consulta: ConsultaPagina): Pagina<T> {
  const inicio = consulta.page * consulta.limit;
  return {
    items: todas.slice(inicio, inicio + consulta.limit),
    page: consulta.page,
    limit: consulta.limit,
    total: todas.length,
    totalPages: Math.ceil(todas.length / consulta.limit),
  };
}

export class CatalogoTiposEstablecimientoEnMemoria implements CatalogoTiposEstablecimiento {
  constructor(private readonly elementos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.elementos;
  }
}

export class RepositorioEmpresaEnMemoria implements RepositorioEmpresa {
  lecturas = 0;
  readonly cambios: DatosEmpresa[] = [];
  color = '';
  colorInterfaz = '';
  anchoTicket = '';
  constructor(private empresa: Empresa | null) {}
  /** Lo que la API refleja en la empresa cuando se sube o borra su logo. */
  cambiarLogo(logo: InfoLogo | null): void {
    if (this.empresa) {
      this.empresa = { ...this.empresa, tieneLogo: logo !== null, logoTipo: logo?.tipo ?? null, logoTamano: logo?.tamano ?? null };
    }
  }
  async obtenerActiva(): Promise<Empresa | null> {
    this.lecturas += 1;
    return this.empresa;
  }
  async actualizar(_id: string, datos: DatosEmpresa): Promise<void> {
    this.cambios.push(datos);
    if (this.empresa) {
      this.empresa = { ...this.empresa, ...datos };
    }
  }
  async obtenerColores(): Promise<ColoresEmpresa> {
    return { ride: this.color, interfaz: this.colorInterfaz, anchoTicket: this.anchoTicket };
  }
  async guardarColorRide(_id: string, color: string): Promise<void> {
    this.color = color;
  }
  async guardarAnchoTicket(_id: string, milimetros: string): Promise<void> {
    this.anchoTicket = milimetros;
  }

  async guardarColorInterfaz(_id: string, codigo: string): Promise<void> {
    this.colorInterfaz = codigo;
  }
}

export class RepositorioEstablecimientosEnMemoria implements RepositorioEstablecimientos {
  readonly creados: DatosEstablecimiento[] = [];
  readonly puntosCreados: DatosPuntoEmision[] = [];
  constructor(
    private establecimientos: Establecimiento[] = [],
    private readonly puntos: Record<string, PuntoEmision[]> = {},
  ) {}
  async listar(_empresaId: string, consulta: ConsultaPagina): Promise<Pagina<Establecimiento>> {
    return cortar(this.establecimientos, consulta);
  }
  async crear(_empresaId: string, datos: DatosEstablecimiento): Promise<void> {
    this.creados.push(datos);
    this.establecimientos = [...this.establecimientos, { id: `e-${this.establecimientos.length + 1}`, ...datos }];
  }
  async actualizar(_empresaId: string, id: string, datos: Omit<DatosEstablecimiento, 'codigo'>): Promise<void> {
    this.establecimientos = this.establecimientos.map((e) => (e.id === id ? { ...e, ...datos } : e));
  }
  async listarPuntos(_empresaId: string, establecimientoId: string, consulta: ConsultaPagina): Promise<Pagina<PuntoEmision>> {
    return cortar(this.puntos[establecimientoId] ?? [], consulta);
  }
  async crearPunto(_empresaId: string, establecimientoId: string, datos: DatosPuntoEmision): Promise<void> {
    this.puntosCreados.push(datos);
    const actuales = this.puntos[establecimientoId] ?? [];
    this.puntos[establecimientoId] = [...actuales, { id: `p-${actuales.length + 1}`, codigo: datos.codigo, descripcion: datos.descripcion, activo: datos.activo }];
  }
  async actualizarPunto(_empresaId: string, establecimientoId: string, id: string, datos: Omit<DatosPuntoEmision, 'codigo'>): Promise<void> {
    this.puntos[establecimientoId] = (this.puntos[establecimientoId] ?? []).map((p) => (p.id === id ? { ...p, ...datos } : p));
  }
}

export class RepositorioCertificadoEnMemoria implements RepositorioCertificado {
  readonly subidas: { archivo: string; contrasena: string }[] = [];
  revocaciones = 0;
  constructor(private certificado: Certificado | null = null, private readonly empresas?: RepositorioEmpresaEnMemoria) {}
  async obtener(): Promise<Certificado | null> {
    return this.certificado;
  }
  async subir(_empresaId: string, archivo: File, contrasena: string): Promise<void> {
    this.subidas.push({ archivo: archivo.name, contrasena });
    this.certificado = {
      id: 'c-1', alias: archivo.name, huellaDigital: 'AA', estado: 'ACTIVO',
      fechaEmisionCertificado: '2026-01-01T00:00:00Z', fechaExpiracionCertificado: '2028-01-01T00:00:00Z',
    };
  }
  async revocar(): Promise<void> {
    this.revocaciones += 1;
    this.certificado = null;
  }
  async subirLogo(_empresaId: string, archivo: File): Promise<void> {
    this.empresas?.cambiarLogo({ tipo: archivo.type, tamano: archivo.size });
  }
  async eliminarLogo(): Promise<void> {
    this.empresas?.cambiarLogo(null);
  }
}

export class RepositorioMiPlanEnMemoria implements RepositorioMiPlan {
  constructor(private readonly planes: readonly PlanVigente[] = [], private readonly falla?: Error) {}
  async listarVigentes(): Promise<readonly PlanVigente[]> {
    if (this.falla) {
      throw this.falla;
    }
    return this.planes;
  }
}

export class ShellEnMemoria implements Shell {
  avisosDeApariencia = 0;
  readonly navegaciones: string[] = [];
  readonly migas: (readonly { label: string }[])[] = [];
  constructor(private readonly permisos: readonly string[] | null = null) {}
  async obtenerPermisos(): Promise<readonly string[] | null> {
    return this.permisos;
  }
  navegar(ruta: string): void {
    this.navegaciones.push(ruta);
  }
  avisarAparienciaCambiada(): void {
    this.avisosDeApariencia += 1;
  }
  ponerMigas(migas: readonly { label: string }[]): void {
    this.migas.push(migas);
  }
}

// Un catálogo de la base de datos con las filas que se le indiquen (sirve para ambientes y regímenes RIMPE).
export class CatalogoEnMemoria implements CatalogoAmbientes, CatalogoRegimenesRimpe {
  constructor(private readonly elementos: readonly ElementoCatalogo[] = []) {}
  async listar(): Promise<readonly ElementoCatalogo[]> {
    return this.elementos;
  }
}
