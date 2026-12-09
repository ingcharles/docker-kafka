package com.facturacion.comprobantes.application.event;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Foto fiscal completa de un comprobante, para que contabilidad-service la contabilice sin llamar de vuelta a este
 * servicio. Se publica en {@code facturacion.comprobante.contable.eventos.v1} (clave = {@code comprobanteId}) con
 * {@code eventType} {@code ComprobanteContabilizable} (el SRI autorizó) o {@code ComprobanteAnulado} (mismo cuerpo, con
 * {@code motivoAnulacion} y {@code anuladoEn}). No lleva RIDE, XML, correo ni dirección del comprador.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ComprobanteContableEventMessage(
    int schemaVersion,
    UUID eventId,
    String eventType,
    int version,
    Instant occurredAt,
    String empresaRuc,
    UUID comprobanteId,
    String tipoComprobante,
    String codigoTipoComprobante,
    String establecimiento,
    String puntoEmision,
    String secuencial,
    String claveAcceso,
    String numeroAutorizacion,
    String ambiente,
    LocalDate fechaEmision,
    Instant fechaAutorizacion,
    String moneda,
    Comprador comprador,
    BigDecimal subtotalSinImpuestos,
    BigDecimal totalDescuento,
    BigDecimal importeTotal,
    List<ImpuestoContable> impuestos,
    List<PagoContable> pagos,
    DocumentoModificado docModificado,
    String motivo,
    List<DocumentoSustentoContable> documentosSustento,
    List<DetalleContable> detalles,
    String motivoAnulacion,
    Instant anuladoEn) {

    /** Quien compra (o el proveedor, en la liquidación de compra); solo lo que contabilidad necesita para terceros y ATS. */
    public record Comprador(String tipoIdentificacion, String identificacion, String razonSocial) {
    }

    /** Base y valor de un impuesto; {@code tarifa} es el porcentaje (15.00 = 15 %). */
    public record ImpuestoContable(String codigo, String codigoPorcentaje, BigDecimal tarifa, BigDecimal baseImponible,
            BigDecimal valor) {
    }

    public record PagoContable(String formaPago, BigDecimal total, String plazo, String unidadTiempo) {
    }

    /** El documento que corrigen las notas de crédito y débito. */
    public record DocumentoModificado(String tipo, String numero, LocalDate fecha) {
    }

    /** Una retención aplicada sobre un documento de sustento (solo en el comprobante de retención). */
    public record RetencionContable(String codigo, String codigoRetencion, BigDecimal porcentaje, BigDecimal baseImponible,
            BigDecimal valor) {
    }

    public record DocumentoSustentoContable(String docSustentoCodigo, String docSustentoNumero, String docSustentoFecha,
            BigDecimal totalSinImpuestos, BigDecimal importeTotal, List<ImpuestoContable> impuestos,
            List<RetencionContable> retenciones, List<PagoContable> pagos) {
    }

    public record DetalleContable(UUID itemId, String codigoPrincipal, BigDecimal cantidad, BigDecimal precioUnitario,
            BigDecimal descuento, List<ImpuestoContable> impuestos) {
    }
}
