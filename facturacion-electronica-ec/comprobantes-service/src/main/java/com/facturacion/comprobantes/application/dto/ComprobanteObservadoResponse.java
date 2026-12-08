package com.facturacion.comprobantes.application.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Un comprobante rechazado o que no llegó a autorizarse, con su motivo, para corregirlo o reemitirlo. */
public record ComprobanteObservadoResponse(UUID id, String tipoComprobante, String numero, Instant fechaEmision,
        String estado, String motivoRechazo, String compradorRazonSocial, BigDecimal importeTotal) {
}
