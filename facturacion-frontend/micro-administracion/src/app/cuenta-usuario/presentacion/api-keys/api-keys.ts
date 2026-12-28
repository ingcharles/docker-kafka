import { Component, computed, effect, inject, type OnInit, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { formatearFecha } from '@facturacion-frontend/comun';
import { Alerta, Avisos,
  DialogoFormulario, Boton, CampoTexto, conFormato, obligatorio, Selector, ServicioConfirmacion, TablaPaginada, ValidarEnvio, type AccionTabla, type ColumnaTabla, type OpcionSelector, } from '@facturacion-frontend/ui';
import { FachadaCuenta } from '../../aplicacion/fachada-cuenta/fachada-cuenta';
import { TEXTO_VIGENTE, describirAlcance, describirEstado } from '../../dominio/cuenta/cuenta';
import type { ApiKey } from '../../dominio/cuenta/interfaces/api-key';
import {
  ERROR_ESTABLECIMIENTO, ERROR_PUNTO_EMISION, ERROR_RUC, EXPIRACION_MAXIMA_DIAS, EXPIRACION_POR_DEFECTO_DIAS, PATRON_CODIGO, PATRON_RUC,
} from '../../dominio/formularios/formularios';

const CONFIRMAR_REVOCAR = '¿Revocar esta api-key? Las integraciones que la usan dejarán de funcionar.';

// Pantalla contenedora: filtros, columnas, formulario de alta y acciones; la paginación, el orden y la exportación son comunes.
@Component({
  selector: 'micro-cuenta-usuario-api-keys',
  imports: [Alerta, Avisos, DialogoFormulario, Boton, CampoTexto, Selector, TablaPaginada, ReactiveFormsModule, ValidarEnvio],
  templateUrl: './api-keys.html',
})
export class ApiKeys implements OnInit {
  protected readonly fachada = inject(FachadaCuenta);
  private readonly confirmacion = inject(ServicioConfirmacion);
  protected readonly texto = new FormControl('', { nonNullable: true });
  protected readonly mostrandoFormulario = signal(false);
  // Al abrir el diálogo no se arrastra el error o el aviso de lo último que se hizo en la pantalla.
  private readonly limpiarAlAbrirMostrandoFormulario = effect(() => {
    if (this.mostrandoFormulario()) {
      untracked(() => this.fachada.limpiarMensajes());
    }
  });
  protected readonly copiada = signal(false);

  protected readonly formulario = new FormGroup({
    nombre: new FormControl('', { nonNullable: true, validators: [obligatorio] }),
    ruc: new FormControl('', { nonNullable: true, validators: [obligatorio, conFormato(PATRON_RUC, ERROR_RUC)] }),
    expiracionEnDias: new FormControl(EXPIRACION_POR_DEFECTO_DIAS, { nonNullable: true, validators: [obligatorio, Validators.min(0), Validators.max(EXPIRACION_MAXIMA_DIAS)] }),
    establecimiento: new FormControl('', { nonNullable: true, validators: [conFormato(PATRON_CODIGO, ERROR_ESTABLECIMIENTO)] }),
    puntoEmision: new FormControl('', { nonNullable: true, validators: [conFormato(PATRON_CODIGO, ERROR_PUNTO_EMISION)] }),
  });

  protected readonly opcionesEmpresa = computed<readonly OpcionSelector[]>(() =>
    this.fachada.empresasDeApiKey().map((empresa) => ({ valor: empresa.ruc, texto: empresa.razonSocial ? `${empresa.ruc} · ${empresa.razonSocial}` : empresa.ruc })),
  );

  protected readonly columnas: readonly ColumnaTabla<ApiKey>[] = [
    { titulo: 'Nombre', valor: (apiKey) => apiKey.nombre, campoOrden: 'nombre' },
    { titulo: 'RUC', valor: (apiKey) => apiKey.ruc, campoOrden: 'ruc' },
    { titulo: 'Rol', valor: (apiKey) => this.fachada.nombreDeRol(apiKey.rol) },
    { titulo: 'Alcance', valor: (apiKey) => describirAlcance(apiKey.establecimiento, apiKey.puntoEmision) },
    { titulo: 'Creada', valor: (apiKey) => formatearFecha(apiKey.fechaCreacion), campoOrden: 'fechaCreacion' },
    { titulo: 'Vence', valor: (apiKey) => formatearFecha(apiKey.fechaExpiracion), campoOrden: 'fechaExpiracion' },
    { titulo: 'Estado', valor: (apiKey) => describirEstado(apiKey) },
  ];

  protected readonly acciones = signal<readonly AccionTabla<ApiKey>[]>([]);

  ngOnInit(): void {
    this.fachada.limpiarMensajes();
    this.fachada.mostrarMigas(null);
    void this.fachada.apiKeys.cargar();
    void this.fachada.cargarEmpresasDeApiKey();
    void this.fachada.cargarRoles();
    void this.fachada.cargarPermisos().then(() => {
      this.acciones.set(this.fachada.puedeEscribir() ? [{ etiqueta: 'Revocar', icono: 'revocar', visible: (apiKey) => describirEstado(apiKey) === TEXTO_VIGENTE, ejecutar: (apiKey) => this.revocar(apiKey) }] : []);
    });
  }

  protected buscar(): void {
    const q = this.texto.value.trim();
    void this.fachada.apiKeys.aplicarFiltros(q ? { q } : {});
  }

  protected alternarFormulario(): void {
    this.mostrandoFormulario.update((valor) => !valor);
    if (this.mostrandoFormulario() && !this.formulario.controls.ruc.value) {
      this.formulario.controls.ruc.setValue(this.fachada.rucInicialDeApiKey());
    }
  }

  protected async crear(): Promise<void> {
    if (await this.fachada.crearApiKey(this.formulario.getRawValue())) {
      this.formulario.reset({ ruc: this.fachada.rucInicialDeApiKey(), expiracionEnDias: EXPIRACION_POR_DEFECTO_DIAS });
      this.mostrandoFormulario.set(false);
      this.copiada.set(false);
    }
  }

  protected async copiarClave(valor: string): Promise<void> {
    await navigator.clipboard.writeText(valor);
    this.copiada.set(true);
  }

  private revocar(apiKey: ApiKey): void {
    void this.confirmacion.confirmar({ mensaje: CONFIRMAR_REVOCAR, etiquetaConfirmar: 'Revocar', peligro: true }).then((aceptado) => {
      if (aceptado) {
        void this.fachada.revocarApiKey(apiKey);
      }
    });
  }
}
