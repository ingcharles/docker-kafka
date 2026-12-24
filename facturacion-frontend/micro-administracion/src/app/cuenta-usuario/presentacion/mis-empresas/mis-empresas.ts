import { Component, type OnInit, inject, signal } from '@angular/core';
import { Avisos, ServicioConfirmacion, TablaPaginada, type AccionTabla, type ColumnaTabla } from '@facturacion-frontend/ui';
import { FachadaCuenta } from '../../aplicacion/fachada-cuenta/fachada-cuenta';
import { describirAlcance } from '../../dominio/cuenta/cuenta';
import type { EmpresaRol } from '../../dominio/cuenta/interfaces/empresa-rol';

const CONFIRMAR_SALIR = '¿Salir de esta empresa? Perderás el acceso hasta que otro administrador te vuelva a agregar.';

// Pantalla contenedora: declara las columnas y delega todo a la fachada; la paginación y la exportación son comunes.
@Component({
  selector: 'micro-cuenta-usuario-mis-empresas',
  imports: [Avisos, TablaPaginada],
  templateUrl: './mis-empresas.html',
})
export class MisEmpresas implements OnInit {
  protected readonly fachada = inject(FachadaCuenta);
  private readonly confirmacion = inject(ServicioConfirmacion);

  protected readonly columnas: readonly ColumnaTabla<EmpresaRol>[] = [
    { titulo: 'RUC', valor: (empresa) => empresa.ruc, campoOrden: 'ruc' },
    { titulo: 'Razón social', valor: (empresa) => empresa.razonSocial ?? '' },
    { titulo: 'Rol', valor: (empresa) => this.fachada.nombreDeRol(empresa.rol), campoOrden: 'rol' },
    { titulo: 'Alcance', valor: (empresa) => describirAlcance(empresa.establecimiento, empresa.puntoEmision) },
  ];

  protected readonly acciones = signal<readonly AccionTabla<EmpresaRol>[]>([]);

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.empresas.cargar();
    void this.fachada.cargarRoles();
    void this.fachada.cargarPermisos().then(() => {
      this.acciones.set(this.fachada.puedeEscribir() ? [{ etiqueta: 'Salir de la empresa', icono: 'salir', ejecutar: (empresa) => this.salir(empresa) }] : []);
    });
  }

  private salir(empresa: EmpresaRol): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_SALIR, etiquetaConfirmar: 'Salir', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.abandonarEmpresa(empresa);
      }
    });
  }
}
