import { Component, type OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, Selector, ServicioConfirmacion, TablaPaginada, type AccionTabla, type ColumnaTabla, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaPersonas } from '../../aplicacion/fachada-personas/fachada-personas';
import {
  EFECTOS_PERMISO, ROLES_EMPRESA, describirEfecto, type Excepcion, type Miembro,
} from '../../dominio/accesos/accesos';

const CONFIRMAR_REVOCAR = '¿Quitar el acceso de esta persona a la empresa? Sus api-keys dejarán de funcionar.';
const CONFIRMAR_QUITAR_EXCEPCION = '¿Quitar esta excepción? La persona vuelve a lo que da su rol.';

// Pantalla contenedora: empresa, alta de personas, cambio de rol y excepciones; la paginación, el orden y la exportación son comunes.
@Component({
  selector: 'micro-administracion-accesos-personas',
  imports: [Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule],
  templateUrl: './personas.html',
})
export class Personas implements OnInit {
  protected readonly fachada = inject(FachadaPersonas);
  private readonly confirmacion = inject(ServicioConfirmacion);
  protected readonly opcionesRol: readonly OpcionSelector[] = ROLES_EMPRESA.map((rol) => ({ valor: rol, texto: rol }));
  protected readonly opcionesEfecto: readonly OpcionSelector[] = EFECTOS_PERMISO.map((efecto) => ({ valor: efecto, texto: describirEfecto(efecto) }));
  protected readonly opcionesPermiso = computed<readonly OpcionSelector[]>(() =>
    this.fachada.permisosDisponibles().map((permiso) => ({ valor: permiso.codigo, texto: `${permiso.codigo} — ${permiso.descripcion}` })),
  );

  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly nuevo = new FormGroup({
    email: new FormControl('', { nonNullable: true }),
    rol: new FormControl<string>('OPERADOR', { nonNullable: true }),
  });
  protected readonly cambioRol = new FormControl<string>('OPERADOR', { nonNullable: true });
  protected readonly excepcion = new FormGroup({
    permiso: new FormControl('', { nonNullable: true }),
    efecto: new FormControl<string>('DENEGAR', { nonNullable: true }),
  });

  protected readonly mostrandoAlta = signal(false);
  protected readonly cambiando = signal<Miembro | null>(null);

  protected readonly columnas: readonly ColumnaTabla<Miembro>[] = [
    { titulo: 'Correo', valor: (miembro) => miembro.email, campoOrden: 'email' },
    { titulo: 'Nombres', valor: (miembro) => `${miembro.nombres} ${miembro.apellidos}`.trim(), campoOrden: 'nombres' },
    { titulo: 'Rol', valor: (miembro) => miembro.rol, campoOrden: 'rol' },
  ];

  protected readonly columnasExcepciones: readonly ColumnaTabla<Excepcion>[] = [
    { titulo: 'Permiso', valor: (excepcion) => excepcion.permiso, campoOrden: 'permiso' },
    { titulo: 'Qué hace', valor: (excepcion) => describirEfecto(excepcion.efecto), campoOrden: 'efecto' },
    { titulo: 'Descripción', valor: (excepcion) => excepcion.descripcion },
  ];

  protected readonly acciones = signal<readonly AccionTabla<Miembro>[]>([]);
  protected readonly accionesExcepciones = signal<readonly AccionTabla<Excepcion>[]>([]);

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.usarEmpresaDelShell();
    void this.fachada.cargarPermisos().then(() => {
      const verExcepciones: AccionTabla<Miembro> = { etiqueta: 'Permisos de la persona', icono: 'permisos', ejecutar: (miembro) => void this.fachada.verExcepciones(miembro) };
      this.acciones.set(this.fachada.puedeEscribir()
        ? [
            verExcepciones,
            { etiqueta: 'Cambiar rol', icono: 'cambiar', ejecutar: (miembro) => this.empezarCambioRol(miembro) },
            { etiqueta: 'Quitar acceso', icono: 'revocar', ejecutar: (miembro) => this.revocar(miembro) },
          ]
        : [verExcepciones]);
      this.accionesExcepciones.set(this.fachada.puedeEscribir()
        ? [{ etiqueta: 'Quitar excepción', icono: 'eliminar', ejecutar: (excepcion) => this.quitarExcepcion(excepcion) }]
        : []);
    });
  }

  protected buscar(): void {
    const q = this.texto.value.trim();
    void this.fachada.miembros.aplicarFiltros(q ? { q } : {});
  }

  protected alternarAlta(): void {
    this.mostrandoAlta.update((valor) => !valor);
  }

  protected async agregar(): Promise<void> {
    if (await this.fachada.agregarMiembro(this.nuevo.getRawValue())) {
      this.nuevo.reset({ rol: 'OPERADOR' });
      this.mostrandoAlta.set(false);
    }
  }

  protected async confirmarCambioRol(): Promise<void> {
    const miembro = this.cambiando();
    if (miembro && (await this.fachada.cambiarRol(miembro, this.cambioRol.value))) {
      this.cambiando.set(null);
    }
  }

  protected async guardarExcepcion(): Promise<void> {
    const { permiso, efecto } = this.excepcion.getRawValue();
    if (await this.fachada.guardarExcepcion(permiso, efecto === 'CONCEDER' ? 'CONCEDER' : 'DENEGAR')) {
      this.excepcion.reset({ efecto: 'DENEGAR' });
    }
  }

  private empezarCambioRol(miembro: Miembro): void {
    this.cambioRol.setValue(miembro.rol);
    this.cambiando.set(miembro);
  }

  private revocar(miembro: Miembro): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_REVOCAR, etiquetaConfirmar: 'Quitar acceso', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.revocarMiembro(miembro);
      }
    });
  }

  private quitarExcepcion(excepcion: Excepcion): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_QUITAR_EXCEPCION, etiquetaConfirmar: 'Quitar excepción', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.quitarExcepcion(excepcion);
      }
    });
  }
}
