import { Component, type OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Alerta, Avisos,
  Boton, CampoTexto, conFormato, DialogoFormulario, obligatorio, Selector, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaEmpresas } from '../../aplicacion/fachada-empresas/fachada-empresas';
import { ERROR_RUC, PATRON_RUC } from '../../dominio/empresas/empresas';
import type { EmpresaRegistrada } from '../../dominio/empresas/interfaces/empresa-registrada';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';

const SI = 'si';
const NO = 'no';

// Pantalla "Empresas": el super administrador ve las registradas, da de alta una o cambia sus datos (el RUC no cambia).
@Component({
  selector: 'micro-super-administracion-empresas',
  imports: [Alerta, Avisos, Boton, CampoTexto, DialogoFormulario, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './empresas.html',
})
export class Empresas implements OnInit {
  protected readonly fachada = inject(FachadaEmpresas);

  protected readonly opcionesAmbiente = computed<readonly OpcionSelector[]>(() => this.fachada.ambientes.opciones());
  protected readonly opcionesSiNo: readonly OpcionSelector[] = [{ valor: NO, texto: 'No' }, { valor: SI, texto: 'Sí' }];
  protected readonly opcionesEstado: readonly OpcionSelector[] = [{ valor: SI, texto: 'Activa' }, { valor: NO, texto: 'Inactiva' }];
  protected readonly columnas: readonly ColumnaTabla<EmpresaRegistrada>[] = [
    { titulo: 'RUC', valor: (empresa) => empresa.ruc },
    { titulo: 'Razón social', valor: (empresa) => empresa.razonSocial },
    { titulo: 'Dirección de la matriz', valor: (empresa) => empresa.direccionMatriz },
    { titulo: 'Ambiente', valor: (empresa) => this.fachada.ambientes.obtenerTexto(empresa.ambiente) },
    { titulo: 'Estado', valor: (empresa) => (empresa.activo ? 'Activa' : 'Inactiva') },
  ];
  protected readonly acciones = computed<readonly AccionTabla<EmpresaRegistrada>[]>(() =>
    this.fachada.puedeEscribir() ? [{ etiqueta: 'Editar la empresa', icono: 'editar', ejecutar: (empresa) => this.abrirEdicion(empresa) }] : [],
  );
  /** La empresa que se está cambiando; null en un alta. */
  protected readonly editando = signal<EmpresaRegistrada | null>(null);

  protected readonly mostrandoFormulario = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrir = effect(() => {
    if (this.mostrandoFormulario()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly formulario = new FormGroup({
    ruc: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_RUC, ERROR_RUC)] }),
    razonSocial: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    nombreComercial: new FormControl('', { nonNullable: true }),
    direccionMatriz: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    ambiente: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    obligadoContabilidad: new FormControl(NO, { nonNullable: true }),
    activo: new FormControl(SI, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.ambientes.cargar();
    void this.fachada.listado.cargar();
  }

  protected alternarFormulario(): void {
    this.editando.set(null);
    this.formulario.reset({ obligadoContabilidad: NO, activo: SI, ambiente: this.fachada.ambientes.predeterminado() ?? '' });
    this.formulario.controls.ruc.enable();
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async guardar(): Promise<void> {
    const { obligadoContabilidad, activo, ...resto } = this.formulario.getRawValue();
    const datos: NuevaEmpresa = { ...resto, obligadoContabilidad: SI === obligadoContabilidad };
    const editando = this.editando();
    const guardada = editando === null
      ? await this.fachada.crear(datos)
      : await this.fachada.actualizar({ ...editando, ...datos, activo: SI === activo });
    if (guardada) {
      this.mostrandoFormulario.set(false);
    }
  }

  private abrirEdicion(empresa: EmpresaRegistrada): void {
    this.editando.set(empresa);
    const { ruc, razonSocial, nombreComercial, direccionMatriz, ambiente } = empresa;
    this.formulario.reset({
      ruc, razonSocial, nombreComercial: nombreComercial ?? '', direccionMatriz, ambiente,
      obligadoContabilidad: empresa.obligadoContabilidad ? SI : NO, activo: empresa.activo ? SI : NO,
    });
    this.formulario.controls.ruc.disable();
    this.mostrandoFormulario.set(true);
  }
}
