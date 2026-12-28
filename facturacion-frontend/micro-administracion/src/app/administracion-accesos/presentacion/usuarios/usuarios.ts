import { Component, computed, effect, inject, type OnInit, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ROL } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, obligatorio, Selector, ServicioConfirmacion, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaUsuarios } from '../../aplicacion/fachada-usuarios/fachada-usuarios';
import { TEXTO_SIN_RESTRICCION, describirAlcance, obtenerAlcance } from '../../dominio/accesos/accesos';
import type { Excepcion } from '../../dominio/accesos/interfaces/excepcion';
import type { Miembro } from '../../dominio/accesos/interfaces/miembro';

const TEXTO_TODOS_LOS_PUNTOS = 'Todos los puntos de emisión';
const SEPARADOR_DESCRIPCION = ' — ';
const CONFIRMAR_REVOCAR = '¿Quitar el acceso de este usuario a la empresa? Sus api-keys dejarán de funcionar.';
const CONFIRMAR_QUITAR_EXCEPCION = '¿Quitar esta excepción? El usuario vuelve a lo que da su rol.';

// Pantalla contenedora: empresa, alta de usuarios, cambio de rol y excepciones; la paginación, el orden y la exportación son comunes.
@Component({
  selector: 'micro-administracion-accesos-usuarios',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './usuarios.html',
})
export class Usuarios implements OnInit {
  protected readonly fachada = inject(FachadaUsuarios);
  private readonly confirmacion = inject(ServicioConfirmacion);
  protected readonly opcionesRol = computed<readonly OpcionSelector[]>(() => this.fachada.roles().map((rol) => ({ valor: rol.codigo, texto: rol.nombre })));
  protected readonly opcionesEfecto = computed<readonly OpcionSelector[]>(() => this.fachada.efectos.opciones());
  protected readonly textoSinRestriccion = TEXTO_SIN_RESTRICCION;
  protected readonly textoTodosLosPuntos = TEXTO_TODOS_LOS_PUNTOS;
  protected readonly opcionesEstablecimiento = computed<readonly OpcionSelector[]>(() =>
    this.fachada.establecimientos().map((sede) => ({ valor: sede.codigo, texto: `${sede.codigo}${SEPARADOR_DESCRIPCION}${sede.direccion}` })),
  );
  protected readonly opcionesPunto = computed<readonly OpcionSelector[]>(() =>
    this.fachada.puntos().map((punto) => ({ valor: punto.codigo, texto: punto.descripcion ? `${punto.codigo}${SEPARADOR_DESCRIPCION}${punto.descripcion}` : punto.codigo })),
  );
  protected readonly opcionesPermiso = computed<readonly OpcionSelector[]>(() =>
    this.fachada.permisosDisponibles().map((permiso) => ({ valor: permiso.codigo, texto: `${permiso.codigo} — ${permiso.descripcion}` })),
  );

  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly nuevo = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [obligatorio, Validators.email] }),
    nombres: new FormControl('', { nonNullable: true }),
    apellidos: new FormControl('', { nonNullable: true }),
    rol: new FormControl<string>(ROL.OPERADOR, { nonNullable: true, validators: [obligatorio] }),
    establecimiento: new FormControl('', { nonNullable: true }),
    puntoEmision: new FormControl('', { nonNullable: true }),
  });
  protected readonly cambioAcceso = new FormGroup({
    rol: new FormControl<string>(ROL.OPERADOR, { nonNullable: true, validators: [obligatorio] }),
    establecimiento: new FormControl('', { nonNullable: true }),
    puntoEmision: new FormControl('', { nonNullable: true }),
  });
  protected readonly excepcion = new FormGroup({
    permiso: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    efecto: new FormControl<string>('DENEGAR', { nonNullable: true, validators: [obligatorio] }),
  });

  protected readonly mostrandoAlta = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoAlta = effect(() => {
    if (this.mostrandoAlta()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly cambiando = signal<Miembro | null>(null);

  protected readonly columnas: readonly ColumnaTabla<Miembro>[] = [
    { titulo: 'Correo', valor: (miembro) => miembro.email, campoOrden: 'email' },
    { titulo: 'Nombres', valor: (miembro) => `${miembro.nombres} ${miembro.apellidos}`.trim(), campoOrden: 'nombres' },
    { titulo: 'Rol', valor: (miembro) => this.fachada.nombreDeRol(miembro.rol), campoOrden: 'rol' },
    { titulo: 'Alcance', valor: (miembro) => describirAlcance(miembro) },
  ];

  protected readonly columnasExcepciones: readonly ColumnaTabla<Excepcion>[] = [
    { titulo: 'Permiso', valor: (excepcion) => excepcion.permiso, campoOrden: 'permiso' },
    { titulo: 'Qué hace', valor: (excepcion) => this.fachada.efectos.obtenerTexto(excepcion.efecto), campoOrden: 'efecto' },
    { titulo: 'Descripción', valor: (excepcion) => excepcion.descripcion },
  ];

  protected readonly acciones = signal<readonly AccionTabla<Miembro>[]>([]);
  protected readonly accionesExcepciones = signal<readonly AccionTabla<Excepcion>[]>([]);

  constructor() {
    // Igual que al cambiar el rol: al elegir otro establecimiento se cargan sus puntos y se limpia el punto anterior.
    this.nuevo.controls.establecimiento.valueChanges.pipe(takeUntilDestroyed()).subscribe((codigo) => {
      this.nuevo.controls.puntoEmision.setValue('');
      void this.fachada.cargarPuntos(codigo);
    });
    // Al cambiar de establecimiento, el punto de emisión anterior deja de valer y se cargan los del nuevo.
    this.cambioAcceso.controls.establecimiento.valueChanges.pipe(takeUntilDestroyed()).subscribe((codigo) => {
      this.cambioAcceso.controls.puntoEmision.setValue('');
      void this.fachada.cargarPuntos(codigo);
    });
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.usarEmpresaDelShell();
    void this.fachada.cargarRoles();
    void this.fachada.cargarPermisos().then(() => {
      const verExcepciones: AccionTabla<Miembro> = { etiqueta: 'Permisos del usuario', icono: 'permisos', ejecutar: (miembro) => void this.fachada.verExcepciones(miembro) };
      this.acciones.set(this.fachada.puedeEscribir()
        ? [
            verExcepciones,
            { etiqueta: 'Cambiar rol y alcance', icono: 'cambiar', ejecutar: (miembro) => void this.empezarCambioAcceso(miembro) },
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
    if (this.mostrandoAlta()) {
      void this.fachada.cargarEstablecimientos();
    }
  }

  protected async agregar(): Promise<void> {
    const { email, nombres, apellidos, rol, establecimiento, puntoEmision } = this.nuevo.getRawValue();
    if (await this.fachada.agregarMiembro({ email, nombres, apellidos, rol, alcance: { establecimiento, puntoEmision } })) {
      this.nuevo.reset({ rol: ROL.OPERADOR });
      this.mostrandoAlta.set(false);
    }
  }

  protected async confirmarCambioAcceso(): Promise<void> {
    const miembro = this.cambiando();
    const { rol, establecimiento, puntoEmision } = this.cambioAcceso.getRawValue();
    if (miembro && (await this.fachada.cambiarAcceso(miembro, rol, { establecimiento, puntoEmision }))) {
      this.cambiando.set(null);
    }
  }

  protected async guardarExcepcion(): Promise<void> {
    const { permiso, efecto } = this.excepcion.getRawValue();
    if (await this.fachada.guardarExcepcion(permiso, efecto === 'CONCEDER' ? 'CONCEDER' : 'DENEGAR')) {
      this.excepcion.reset({ efecto: 'DENEGAR' });
    }
  }

  private async empezarCambioAcceso(miembro: Miembro): Promise<void> {
    const alcance = obtenerAlcance(miembro);
    this.cambioAcceso.setValue({ rol: miembro.rol, ...alcance }, { emitEvent: false });
    this.cambiando.set(miembro);
    await this.fachada.cargarEstablecimientos();
    await this.fachada.cargarPuntos(alcance.establecimiento);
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
