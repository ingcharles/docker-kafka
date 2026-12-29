import { Component, type OnInit, computed, effect, inject } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ANCHO_TICKET_POR_DEFECTO_MM } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  Boton, CampoTexto, conFormato, obligatorio, obligatorioSi, Selector, ValidarEnvio, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaEmpresa } from '../../aplicacion/fachada-empresa/fachada-empresa';
import { CODIGO_COLOR_PLATAFORMA, COLOR_HEX, TONO_RIDE_PLATAFORMA, armarOpcionesColorRide, ERROR_AGENTE_RETENCION, ERROR_CODIGO_DEFECTO, ERROR_COLOR, RESOLUCION_AGENTE, TRES_DIGITOS } from '../../dominio/empresa/empresa';
import type { Empresa } from '../../dominio/empresa/interfaces/empresa';

const SI = 'si';
const NO = 'no';
/** Valor del selector cuando la empresa no es RIMPE (la API recibe null). */
const SIN_RIMPE = '';

// Pantalla "Datos de la empresa": lo que sale en cada comprobante (razón social, dirección, ambiente) los colores del RIDE y de la aplicación y el tamaño del ticket.
// El RUC es de la empresa y no se cambia. Escribir exige configuracion-empresa:write; la API lo valida igual.
@Component({
  selector: 'micro-configuracion-empresa-datos-empresa',
  imports: [Alerta, Avisos, Boton, CampoTexto, Selector, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './datos-empresa.html',
})
export class DatosEmpresa implements OnInit {
  protected readonly fachada = inject(FachadaEmpresa);

  protected readonly opcionesAmbiente = computed<readonly OpcionSelector[]>(() => this.fachada.ambientes.opciones());
  protected readonly opcionesSiNo: readonly OpcionSelector[] = [
    { valor: NO, texto: 'No' },
    { valor: SI, texto: 'Sí' },
  ];

  protected readonly opcionesRegimen = computed<readonly OpcionSelector[]>(() => [
    { valor: SIN_RIMPE, texto: 'No es RIMPE' },
    ...this.fachada.regimenes.opciones(),
  ]);

  protected readonly opcionesColor = computed<readonly OpcionSelector[]>(() => this.fachada.coloresInterfaz.opciones());

  protected readonly opcionesAnchoTicket = computed<readonly OpcionSelector[]>(() => this.fachada.anchosTicket.opciones());

  protected readonly opcionesColorRide = computed<readonly OpcionSelector[]>(() =>
    armarOpcionesColorRide(this.fachada.coloresRide.elementos(), (this.fachada.color() || TONO_RIDE_PLATAFORMA).toLowerCase()),
  );

  // Los selectores Sí/No se crean antes del formulario: los validadores de los números se evalúan al construir cada control,
  // cuando `this.formulario` todavía no existe.
  private readonly seleccionEspecial = new FormControl(NO, { nonNullable: true });
  private readonly seleccionGran = new FormControl(NO, { nonNullable: true });
  private readonly seleccionAgente = new FormControl(NO, { nonNullable: true });

  protected readonly formulario = new FormGroup({
    razonSocial: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    nombreComercial: new FormControl('', { nonNullable: true }),
    direccionMatriz: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    ambiente: new FormControl<string>('', { nonNullable: true, validators: [obligatorio] }),
    obligadoContabilidad: new FormControl(NO, { nonNullable: true }),
    contribuyenteEspecial: this.seleccionEspecial,
    numeroContribuyenteEspecial: new FormControl('', {
      nonNullable: true,
      validators: [obligatorioSi(() => this.seleccionEspecial.value === SI)],
    }),
    esGranContribuyente: this.seleccionGran,
    numeroResolucionGranContribuyente: new FormControl('', {
      nonNullable: true,
      validators: [obligatorioSi(() => this.seleccionGran.value === SI)],
    }),
    esAgenteRetencion: this.seleccionAgente,
    agenteRetencion: new FormControl('', {
      nonNullable: true,
      validators: [obligatorioSi(() => this.seleccionAgente.value === SI), conFormato(RESOLUCION_AGENTE, ERROR_AGENTE_RETENCION)],
    }),
    regimenRimpe: new FormControl<string>(SIN_RIMPE, { nonNullable: true }),
    establecimientoDefecto: new FormControl('001', { nonNullable: true, validators: [obligatorio, conFormato(TRES_DIGITOS, ERROR_CODIGO_DEFECTO)] }),
    puntoEmisionDefecto: new FormControl('001', { nonNullable: true, validators: [obligatorio, conFormato(TRES_DIGITOS, ERROR_CODIGO_DEFECTO)] }),
    color: new FormControl('', { nonNullable: true, validators: [conFormato(COLOR_HEX, ERROR_COLOR)] }),
    colorInterfaz: new FormControl('', { nonNullable: true }),
    anchoTicket: new FormControl('', { nonNullable: true }),
  });

  constructor() {
    // Los números dependen de su selector Sí/No: al cambiarlo se vuelve a evaluar si son obligatorios.
    const { contribuyenteEspecial, numeroContribuyenteEspecial, esGranContribuyente, numeroResolucionGranContribuyente, esAgenteRetencion, agenteRetencion } = this.formulario.controls;
    contribuyenteEspecial.valueChanges.subscribe(() => numeroContribuyenteEspecial.updateValueAndValidity());
    esGranContribuyente.valueChanges.subscribe(() => numeroResolucionGranContribuyente.updateValueAndValidity());
    esAgenteRetencion.valueChanges.subscribe(() => agenteRetencion.updateValueAndValidity());
    // Cuando llegan los datos (o cambian tras guardar) se vuelcan al formulario; sin permiso queda de solo lectura.
    effect(() => {
      const empresa = this.fachada.empresa();
      if (empresa) {
        this.volcar(empresa, this.fachada.color(), this.fachada.colorInterfaz(), this.fachada.anchoTicket());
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
        ambiente: valores.ambiente,
        obligadoContabilidad: valores.obligadoContabilidad === SI,
        contribuyenteEspecial: valores.contribuyenteEspecial === SI,
        numeroContribuyenteEspecial: valores.contribuyenteEspecial === SI ? valores.numeroContribuyenteEspecial.trim() : null,
        esGranContribuyente: valores.esGranContribuyente === SI,
        numeroResolucionGranContribuyente: valores.esGranContribuyente === SI ? valores.numeroResolucionGranContribuyente.trim() : null,
        agenteRetencion: valores.esAgenteRetencion === SI ? valores.agenteRetencion.trim() : null,
        regimenRimpe: valores.regimenRimpe === SIN_RIMPE ? null : valores.regimenRimpe,
        establecimientoDefecto: valores.establecimientoDefecto,
        puntoEmisionDefecto: valores.puntoEmisionDefecto,
        activo: this.fachada.empresa()?.activo ?? true,
      },
      valores.color.trim(),
      valores.colorInterfaz,
      valores.anchoTicket,
    );
  }

  /** Clases de la muestra junto al selector: enseña el color elegido antes de guardarlo. */
  protected get claseMuestra(): string {
    const codigo = this.formulario.controls.colorInterfaz.value;
    return `muestra color-${codigo.toLowerCase()}`;
  }

  /** El tono con el que saldrá el RIDE. */
  protected get tonoRide(): string {
    return this.formulario.controls.color.value;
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

  private volcar(empresa: Empresa, color: string, colorInterfaz: string, anchoTicket: string): void {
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
      // Sin valor propio se muestra, ya elegido, el que se aplica.
      color: (color || TONO_RIDE_PLATAFORMA).toLowerCase(),
      colorInterfaz: colorInterfaz || CODIGO_COLOR_PLATAFORMA,
      anchoTicket: anchoTicket || String(ANCHO_TICKET_POR_DEFECTO_MM),
    });
  }
}
