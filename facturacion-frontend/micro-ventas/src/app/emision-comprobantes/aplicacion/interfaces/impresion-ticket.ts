/** El ticket de un comprobante ya emitido (comprobantes-service), en texto plano ajustado al papel. */
export interface ImpresionTicket {
  obtenerTexto(id: string, anchoMm: number): Promise<string>;
}
