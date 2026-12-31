import { Component, computed, inject, type OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Alerta, Boton, CampoTexto, conFormato, DialogoFormulario, obligatorio, SelectorPaginado, ValidarEnvio, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaSuscripciones } from '../../aplicacion/fachada-suscripciones/fachada-suscripciones';
import { armarEmisor, ERROR_ESTABLECIMIENTO, ERROR_PUNTO_EMISION, PATRON_CODIGO_TRES_DIGITOS } from '../../dominio/suscripciones/suscripciones';

// Qué empresa de la plataforma factura los planes. Se elige una ya registrada (con su certificado) y desde qué punto emite.
@Component({
  selector: 'micro-super-administracion-emisor-planes',
  imports: [Alerta, Boton, CampoTexto, DialogoFormulario, ReactiveFormsModule, SelectorPaginado, ValidarEnvio],
  templateUrl: './emisor-planes.html',
})
export class EmisorPlanes implements OnInit {
  protected readonly fachada = inject(FachadaSuscripciones);
  readonly mostrandoFormulario = signal(false);

  protected readonly opcionesEmpresa = computed<readonly OpcionSelector[]>(() =>
    this.fachada.empresas().map((empresa) => ({ valor: empresa.ruc, texto: `${empresa.ruc} · ${empresa.razonSocial}` })));
  protected readonly formulario = new FormGroup({
    ruc: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    establecimiento: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_CODIGO_TRES_DIGITOS, ERROR_ESTABLECIMIENTO)] }),
    puntoEmision: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_CODIGO_TRES_DIGITOS, ERROR_PUNTO_EMISION)] }),
  });

  constructor() {
    // Al elegir la empresa se proponen su establecimiento y punto por defecto.
    this.formulario.controls.ruc.valueChanges.pipe(takeUntilDestroyed()).subscribe((ruc) => {
      const empresa = this.fachada.empresas().find((candidata) => candidata.ruc === ruc);
      this.formulario.patchValue({ establecimiento: empresa?.establecimientoDefecto ?? '', puntoEmision: empresa?.puntoEmisionDefecto ?? '' });
    });
  }

  ngOnInit(): void {
    void this.fachada.cargarEmisor();
  }

  protected alternarFormulario(): void {
    this.fachada.limpiarMensajes();
    const actual = this.fachada.emisor();
    this.formulario.reset({ ruc: actual?.ruc ?? '' }, { emitEvent: false });
    this.formulario.patchValue({ establecimiento: actual?.establecimiento ?? '', puntoEmision: actual?.puntoEmision ?? '' });
    if (actual) {
      void this.fachada.cargarHastaEmpresa(actual.ruc);
    }
    this.mostrandoFormulario.update((visible) => !visible);
  }

  protected async guardar(): Promise<void> {
    const { ruc, establecimiento, puntoEmision } = this.formulario.getRawValue();
    await this.fachada.cargarHastaEmpresa(ruc);
    const empresa = this.fachada.empresas().find((candidata) => candidata.ruc === ruc);
    if (empresa && (await this.fachada.guardarEmisor(armarEmisor(empresa, establecimiento, puntoEmision)))) {
      this.mostrandoFormulario.set(false);
    }
  }
}
