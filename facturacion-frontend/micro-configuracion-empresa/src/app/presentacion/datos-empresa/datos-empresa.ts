import { Component, type OnInit, effect, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Boton, CampoTexto, Selector, type OpcionSelector } from '@facturacion-frontend/ui';
import { FachadaEmpresa } from '../../aplicacion/fachada-empresa/fachada-empresa';
import { AMBIENTES, REGIMENES_RIMPE, type Ambiente, type Empresa, type RegimenRimpe } from '../../dominio/empresa/empresa';

const SI = 'si';
const NO = 'no';
/** Valor del selector cuando la empresa no es RIMPE (la API recibe null). */
const SIN_RIMPE = '';
const TEXTO_REGIMEN: Readonly<Record<RegimenRimpe, string>> = {
  RIMPE: 'RIMPE emprendedor',
  NEGOCIO_POPULAR: 'RIMPE negocio popular',
};

// Pantalla "Datos de la empresa": lo que sale en cada comprobante (razón social, dirección, ambiente) y el color del RIDE.
// El RUC es de la empresa y no se cambia. Escribir exige configuracion-empresa:write; la API lo valida igual.
@Component({
  selector: 'micro-configuracion-empresa-datos-empresa',
  imports: [Boton, CampoTexto, Selector, ReactiveFormsModule],
  templateUrl: './datos-empresa.html',
})
export class DatosEmpresa implements OnInit {
  protected readonly fachada = inject(FachadaEmpresa);

  protected readonly opcionesAmbiente: readonly OpcionSelector[] = AMBIENTES.map((valor) => ({
    valor,
    texto: valor === 'PRUEBAS' ? 'Pruebas' : 'Producción',
  }));
  protected readonly opcionesSiNo: readonly OpcionSelector[] = [
    { valor: NO, texto: 'No' },
    { valor: SI, texto: 'Sí' },
  ];

  protected readonly opcionesRegimen: readonly OpcionSelector[] = [
    { valor: SIN_RIMPE, texto: 'No es RIMPE' },
    ...REGIMENES_RIMPE.map((valor) => ({ valor, texto: TEXTO_REGIMEN[valor] })),
  ];

  protected readonly formulario = new FormGroup({
    razonSocial: new FormControl('', { nonNullable: true }),
    nombreComercial: new FormControl('', { nonNullable: true }),
    direccionMatriz: new FormControl('', { nonNullable: true }),
    ambiente: new FormControl<string>('PRUEBAS', { nonNullable: true }),
    obligadoContabilidad: new FormControl(NO, { nonNullable: true }),
    contribuyenteEspecial: new FormControl(NO, { nonNullable: true }),
    numeroContribuyenteEspecial: new FormControl('', { nonNullable: true }),
    esGranContribuyente: new FormControl(NO, { nonNullable: true }),
    numeroResolucionGranContribuyente: new FormControl('', { nonNullable: true }),
    esAgenteRetencion: new FormControl(NO, { nonNullable: true }),
    agenteRetencion: new FormControl('', { nonNullable: true }),
    regimenRimpe: new FormControl<string>(SIN_RIMPE, { nonNullable: true }),
    establecimientoDefecto: new FormControl('001', { nonNullable: true }),
    puntoEmisionDefecto: new FormControl('001', { nonNullable: true }),
    color: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // Cuando llegan los datos (o cambian tras guardar) se vuelcan al formulario; sin permiso queda de solo lectura.
    effect(() => {
      const empresa = this.fachada.empresa();
      if (empresa) {
        this.volcar(empresa, this.fachada.color());
      }
      if (this.fachada.puedeEscribir()) {
        this.formulario.enable();
      } else {
        this.formulario.disable();
      }
    });
  }

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.cargarPermisos();
    void this.fachada.cargar();
  }

  protected async guardar(): Promise<void> {
    const valores = this.formulario.getRawValue();
    await this.fachada.guardar(
      {
        razonSocial: valores.razonSocial.trim(),
        nombreComercial: valores.nombreComercial.trim() || null,
        direccionMatriz: valores.direccionMatriz.trim(),
        ambiente: valores.ambiente as Ambiente,
        obligadoContabilidad: valores.obligadoContabilidad === SI,
        contribuyenteEspecial: valores.contribuyenteEspecial === SI,
        numeroContribuyenteEspecial: valores.contribuyenteEspecial === SI ? valores.numeroContribuyenteEspecial.trim() : null,
        esGranContribuyente: valores.esGranContribuyente === SI,
        numeroResolucionGranContribuyente: valores.esGranContribuyente === SI ? valores.numeroResolucionGranContribuyente.trim() : null,
        agenteRetencion: valores.esAgenteRetencion === SI ? valores.agenteRetencion.trim() : null,
        regimenRimpe: valores.regimenRimpe === SIN_RIMPE ? null : (valores.regimenRimpe as RegimenRimpe),
        establecimientoDefecto: valores.establecimientoDefecto,
        puntoEmisionDefecto: valores.puntoEmisionDefecto,
        activo: this.fachada.empresa()?.activo ?? true,
      },
      valores.color.trim(),
    );
  }

  protected get esContribuyenteEspecial(): boolean {
    return this.formulario.controls.contribuyenteEspecial.value === SI;
  }

  protected get esGranContribuyente(): boolean {
    return this.formulario.controls.esGranContribuyente.value === SI;
  }

  protected get esAgenteRetencion(): boolean {
    return this.formulario.controls.esAgenteRetencion.value === SI;
  }

  private volcar(empresa: Empresa, color: string): void {
    this.formulario.setValue({
      razonSocial: empresa.razonSocial,
      nombreComercial: empresa.nombreComercial ?? '',
      direccionMatriz: empresa.direccionMatriz,
      ambiente: empresa.ambiente,
      obligadoContabilidad: empresa.obligadoContabilidad ? SI : NO,
      contribuyenteEspecial: empresa.contribuyenteEspecial ? SI : NO,
      numeroContribuyenteEspecial: empresa.numeroContribuyenteEspecial ?? '',
      esGranContribuyente: empresa.esGranContribuyente ? SI : NO,
      numeroResolucionGranContribuyente: empresa.numeroResolucionGranContribuyente ?? '',
      esAgenteRetencion: empresa.agenteRetencion ? SI : NO,
      agenteRetencion: empresa.agenteRetencion ?? '',
      regimenRimpe: empresa.regimenRimpe ?? SIN_RIMPE,
      establecimientoDefecto: empresa.establecimientoDefecto,
      puntoEmisionDefecto: empresa.puntoEmisionDefecto,
      color,
    });
  }
}
