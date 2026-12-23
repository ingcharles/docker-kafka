import { Component, type OnInit, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  Boton, CampoTexto, conFormato, DialogoFormulario, obligatorio, Selector, TablaPaginada, ValidarEnvio, type ColumnaTabla, type OpcionSelector,
} from '@facturacion-frontend/ui';
import { FachadaEmpresas } from '../../aplicacion/fachada-empresas/fachada-empresas';
import { ERROR_RUC, PATRON_RUC } from '../../dominio/empresas/empresas';
import type { NuevaEmpresa } from '../../dominio/empresas/interfaces/nueva-empresa';

const SI = 'si';
const NO = 'no';

// Pantalla "Empresas": el super administrador da de alta una empresa (RUC, razón social, dirección y ambiente del SRI).
@Component({
  selector: 'micro-super-administracion-empresas',
  imports: [Boton, CampoTexto, DialogoFormulario, ReactiveFormsModule, Selector, TablaPaginada, ValidarEnvio],
  templateUrl: './empresas.html',
})
export class Empresas implements OnInit {
  protected readonly fachada = inject(FachadaEmpresas);

  protected readonly opcionesAmbiente = computed<readonly OpcionSelector[]>(() => this.fachada.ambientes.opciones());
  protected readonly opcionesSiNo: readonly OpcionSelector[] = [{ valor: NO, texto: 'No' }, { valor: SI, texto: 'Sí' }];
  protected readonly columnas: readonly ColumnaTabla<NuevaEmpresa>[] = [
    { titulo: 'RUC', valor: (empresa) => empresa.ruc },
    { titulo: 'Razón social', valor: (empresa) => empresa.razonSocial },
    { titulo: 'Dirección de la matriz', valor: (empresa) => empresa.direccionMatriz },
  ];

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
  });

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.ambientes.cargar();
    void this.fachada.listado.cargar();
  }

  protected alternarFormulario(): void {
    this.formulario.reset({ obligadoContabilidad: NO });
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async crear(): Promise<void> {
    const { obligadoContabilidad, ...resto } = this.formulario.getRawValue();
    if (await this.fachada.crear({ ...resto, obligadoContabilidad: SI === obligadoContabilidad })) {
      this.mostrandoFormulario.set(false);
    }
  }
}
