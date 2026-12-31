package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

/**
 * @param valor         lo que entró (transferencia, tarjeta, efectivo...)
 * @param valorRetenido lo que el cliente retuvo como agente de retención; también cancela la deuda
 */
public record PagoSuscripcion(UUID id, UUID suscripcionId, String formaPago, BigDecimal valor, BigDecimal valorRetenido,
        String referencia, LocalDate pagadoEn, UUID registradoPor, Instant creadoEn) {

    public BigDecimal calcularAporte() {
        return valor.add(valorRetenido);
    }
}
