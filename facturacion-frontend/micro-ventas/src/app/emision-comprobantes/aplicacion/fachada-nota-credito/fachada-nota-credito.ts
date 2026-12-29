import type { FacturaEmitida } from '../../dominio/factura-emitida/interfaces/factura-emitida';
import { Injectable, inject, signal } from '@angular/core';
import { obtenerHoyEcuador, obtenerMensajeDeError } from '@facturacion-frontend/comun';
import type { ComprobanteEmitido } from '../../dominio/emitido/interfaces/comprobante-emitido';
import type { EmpresaEmisora } from '../../dominio/emisor/interfaces/empresa-emisora';
import type { PuntoVenta } from '../../dominio/emisor/interfaces/punto-venta';
import type { BorradorNotaCredito } from '../../dominio/nota-credito/interfaces/borrador-nota-credito';
import type { DocumentoModificado } from '../../dominio/nota-credito/interfaces/documento-modificado';
import { DOCUMENTO_VACIO, validarNotaCredito } from '../../dominio/nota-credito/nota-credito';
import { FachadaFactura } from '../fachada-factura/fachada-factura';
import { BUSQUEDA_FACTURAS, EMISION_NOTA_CREDITO } from '../puertos';

export const AVISO_NOTA_EMITIDA = 'Nota de crédito emitida. Se firma y se envía al SRI en segundo plano.';
export const AVISO_NOTA_REPETIDA = 'Esta nota de crédito ya se había emitido: no se creó otra.';

// Caso de uso "emitir una nota de crédito": el mismo emisor, comprador y detalle que la factura (hereda su estado), sin pagos,
// más la factura que corrige y el motivo. Se emite por su propia estrategia (puerto EMISION_NOTA_CREDITO).
@Injectable()
export class FachadaNotaCredito extends FachadaFactura {
  private readonly emisionNota = inject(EMISION_NOTA_CREDITO);
  private readonly facturas = inject(BUSQUEDA_FACTURAS);

  readonly documento = signal<DocumentoModificado>(DOCUMENTO_VACIO);

  override readonly permiteDevolver = true;
  protected override readonly avisoEmitido: string = AVISO_NOTA_EMITIDA;
  protected override readonly avisoRepetido: string = AVISO_NOTA_REPETIDA;

  cambiarDocumento(documento: DocumentoModificado): void {
    this.documento.set(documento);
  }

  /** La factura elegida llena qué se corrige, a quién (la nota va al mismo comprador) y sus líneas. */
  async usarFactura(factura: FacturaEmitida): Promise<void> {
    this.documento.update((documento) => ({ ...documento, numero: factura.numero, fecha: factura.fecha }));
    this.comprador.set({
      tipoIdentificacion: factura.tipoIdentificacion, identificacion: factura.identificacion, razonSocial: factura.razonSocial, direccion: factura.direccion, correo: factura.correo,
    });
    await this.copiarLineas(factura.id);
  }

  /** Trae las líneas de la factura; si no se puede, la nota queda para escribirlas a mano. */
  protected async copiarLineas(facturaId: string): Promise<void> {
    try {
      this.reemplazarLineas(await this.facturas.obtenerLineas(facturaId));
    } catch (error) {
      this.errorAccion.set(obtenerMensajeDeError(error));
    }
  }

  /** La nota tal como se enviaría. */
  armarBorradorNota(): BorradorNotaCredito {
    return { comprador: this.comprador(), documento: this.documento(), lineas: this.lineas(), adicionales: this.adicionales() };
  }

  protected override armarErrores(): string[] {
    return validarNotaCredito(this.armarBorradorNota(), obtenerHoyEcuador());
  }

  protected override enviar(emisor: EmpresaEmisora, puntoVenta: PuntoVenta, clave: string): Promise<ComprobanteEmitido> {
    return this.emisionNota.emitir({ emisor, puntoVenta, borrador: this.armarBorradorNota() }, clave);
  }

  override nuevoComprobante(): void {
    super.nuevoComprobante();
    this.documento.set(DOCUMENTO_VACIO);
  }
}
