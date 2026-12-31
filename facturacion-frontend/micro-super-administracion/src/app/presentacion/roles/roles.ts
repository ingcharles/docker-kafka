import { Component, type OnInit, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Avisos, Boton, Selector, ServicioConfirmacion, TablaPaginada, type AccionTabla, type ColumnaTabla, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaRoles } from '../../aplicacion/fachada-roles/fachada-roles';
import type { PermisoDeRol } from '../../dominio/plataforma/interfaces/permiso-de-rol';
import type { Rol } from '../../dominio/plataforma/interfaces/rol';

const TODOS = '';
const SI = 'si';
const NO = 'no';
const CONFIRMAR_QUITAR = '¿Quitar este permiso al rol? Aplica a todas las empresas de la plataforma.';
const CONFIRMAR_ASIGNAR = '¿Dar este permiso al rol? Aplica a todas las empresas de la plataforma.';

// Pantalla contenedora: roles y, al elegir uno, qué permisos da. Cambiarlo solo lo permite la API a un super administrador.
@Component({
  selector: 'micro-super-administracion-roles',
  imports: [Avisos, Boton, Selector, TablaPaginada, ReactiveFormsModule],
  templateUrl: './roles.html',
})
export class Roles implements OnInit {
  protected readonly fachada = inject(FachadaRoles);
  private readonly confirmacion = inject(ServicioConfirmacion);
  protected readonly filtroAsignado = new FormControl(TODOS, { nonNullable: true });
  protected readonly opcionesFiltro: readonly OpcionSelector[] = [
    { valor: TODOS, texto: 'Todos los permisos' },
    { valor: SI, texto: 'Solo los que da el rol' },
    { valor: NO, texto: 'Solo los que no da' },
  ];

  protected readonly columnasRoles: readonly ColumnaTabla<Rol>[] = [
    { titulo: 'Rol', valor: (rol) => rol.nombre, campoOrden: 'nombre' },
    { titulo: 'Código', valor: (rol) => rol.codigo, campoOrden: 'codigo' },
    { titulo: 'Qué puede hacer', valor: (rol) => rol.descripcion, campoOrden: 'descripcion' },
    { titulo: 'Permisos', numerica: true, valor: (rol) => rol.permisos, campoOrden: 'permisos' },
  ];

  protected readonly columnasPermisos: readonly ColumnaTabla<PermisoDeRol>[] = [
    { titulo: 'Permiso', valor: (permiso) => permiso.permiso, campoOrden: 'permiso' },
    { titulo: 'Módulo', valor: (permiso) => permiso.modulo, campoOrden: 'modulo' },
    { titulo: 'Acción', valor: (permiso) => permiso.accion, campoOrden: 'accion' },
    { titulo: 'Descripción', valor: (permiso) => permiso.descripcion },
    { titulo: 'Lo da el rol', valor: (permiso) => (permiso.asignado ? 'Sí' : 'No'), campoOrden: 'asignado' },
  ];

  protected readonly accionesRoles: readonly AccionTabla<Rol>[] = [
    { etiqueta: 'Ver permisos', icono: 'ver', ejecutar: (rol) => void this.fachada.elegirRol(rol) },
  ];
  protected readonly accionesPermisos = signal<readonly AccionTabla<PermisoDeRol>[]>([]);

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.roles.cargar();
    void this.fachada.cargarPermisos().then(() => {
      this.accionesPermisos.set(this.fachada.puedeEscribir()
        ? [
            { etiqueta: 'Dar el permiso', icono: 'agregar', visible: (permiso) => !permiso.asignado, ejecutar: (permiso) => this.asignar(permiso) },
            { etiqueta: 'Quitar el permiso', icono: 'eliminar', visible: (permiso) => permiso.asignado, ejecutar: (permiso) => this.quitar(permiso) },
          ]
        : []);
    });
  }

  protected filtrar(): void {
    const valor = this.filtroAsignado.value;
    void this.fachada.permisosDeRol.aplicarFiltros(valor === TODOS ? {} : { asignado: valor === SI });
  }

  private asignar(permiso: PermisoDeRol): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_ASIGNAR, etiquetaConfirmar: 'Dar permiso' }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.asignarPermiso(permiso);
      }
    });
  }

  private quitar(permiso: PermisoDeRol): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_QUITAR, etiquetaConfirmar: 'Quitar permiso', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.quitarPermiso(permiso);
      }
    });
  }
}
