import { Injectable, computed, inject, signal } from '@angular/core';
import { buscarPredeterminado, obtenerHoyEcuador } from '@facturacion-frontend/comun';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import { IMPUESTO_IVA } from '../../dominio/calculo/calculo';
import type { BorradorNotaDebito } from '../../dominio/nota-debito/interfaces/borrador-nota-debito';
import type { DatosMotivo } from '../../dominio/nota-debito/interfaces/datos-motivo';
import type { MotivoDebito } from '../../dominio/nota-debito/interfaces/motivo-debito';
import { calcularTotalesNotaDebito, validarNotaDebito } from '../../dominio/nota-debito/nota-debito';
import { resolverImpuesto } from '../../dominio/tarifa/tarifa';
import { FachadaNotaCredito } from '../fachada-nota-credito/fachada-nota-credito';
import { EMISION_NOTA_DEBITO } from '../puertos';

export const AVISO_DEBITO_EMITIDA = 'Nota de débito emitida. Se firma y se envía al SRI en segundo plano.';
export const AVISO_DEBITO_REPETIDA = 'Esta nota de débito ya se había emitido: no se creó otra.';

// Caso de uso "emitir una nota de débito": el mismo emisor, comprador y factura de referencia que la nota de crédito (hereda su
// estado), pero en lugar de líneas lleva motivos de cobro y un IVA calculado sobre su suma. Se emite por su propio puerto.
@Injectable()
export class FachadaNotaDebito extends FachadaNotaCredito {
  private readonly emisionDebito = inject(EMISION_NOTA_DEBITO);
  private siguienteMotivo = 1;

  readonly motivos = signal<readonly MotivoDebito[]>([]);
  /** Código del porcentaje de IVA elegido (Tabla 17); vacío mientras no se elige. */
  readonly codigoIva = signal('');
  readonly impuesto = computed(() => resolverImpuesto(this.tarifas(), IMPUESTO_IVA, this.codigoIva()));
  readonly totalesDebito = computed(() => calcularTotalesNotaDebito(this.motivos(), this.impuesto()?.tarifa ?? null));

  protected override readonly avisoEmitido = AVISO_DEBITO_EMITIDA;
  protected override readonly avisoRepetido = AVISO_DEBITO_REPETIDA;

  /** Una nota de débito cobra motivos, no productos: de la factura solo toma la cabecera. */
  protected override async copiarLineas(): Promise<void> {
    return;
  }

  agregarMotivo(datos: DatosMotivo): void {
    this.motivos.update((motivos) => [...motivos, { ...datos, clave: this.siguienteMotivo++ }]);
  }

  cambiarMotivo(motivo: MotivoDebito): void {
    this.motivos.update((motivos) => motivos.map((actual) => (actual.clave === motivo.clave ? motivo : actual)));
  }

  quitarMotivo(clave: number): void {
    this.motivos.update((motivos) => motivos.filter((motivo) => motivo.clave !== clave));
  }

  elegirIva(codigoPorcentaje: string): void {
    this.codigoIva.set(codigoPorcentaje);
  }

  /** La nota tal como se enviaría. */
  armarBorradorDebito(): BorradorNotaDebito {
    return { comprador: this.comprador(), documento: this.documento(), motivos: this.motivos(), impuesto: this.impuesto(), adicionales: this.adicionales() };
  }

  protected override armarErrores(): string[] {
    return validarNotaDebito(this.armarBorradorDebito(), obtenerHoyEcuador());
  }

  protected override enviar(emisor: EmpresaEmisora, puntoVenta: PuntoVenta, clave: string): Promise<ComprobanteEmitido> {
    return this.emisionDebito.emitir({ emisor, puntoVenta, borrador: this.armarBorradorDebito() }, clave);
  }

  override nuevoComprobante(): void {
    super.nuevoComprobante();
    this.motivos.set([]);
    this.codigoIva.set('');
    this.aplicarPredeterminados();
  }

  protected override aplicarPredeterminados(): void {
    super.aplicarPredeterminados();
    if (this.codigoIva() === '') {
      this.codigoIva.set(buscarPredeterminado(this.tarifasIva())?.codigoPorcentaje ?? '');
    }
  }
}
