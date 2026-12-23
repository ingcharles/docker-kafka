package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

/** Un comprobante rechazado o que no llegó a autorizarse. */
public record ComprobanteObservado(UUID id, String tipoComprobante, String numero, Instant fechaEmision, String estado, String motivoRechazo, String compradorRazonSocial, BigDecimal importeTotal) {
}
