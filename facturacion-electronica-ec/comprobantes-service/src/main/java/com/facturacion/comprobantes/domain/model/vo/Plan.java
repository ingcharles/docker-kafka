package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;
import java.math.RoundingMode;

import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;

/**
 * Plan del catálogo {@code plan}.
 *
 * @param comprobantesIncluidos cuántos se pueden emitir en la vigencia; {@code null} = sin tope
 * @param precio                sin IVA
 * @param ivaCodigoPorcentaje   tarifa de IVA con la que se factura (catálogo de tarifas)
 */
public record Plan(String codigo, String descripcion, String categoria, PeriodicidadPlan periodicidad, Integer comprobantesIncluidos,
        BigDecimal precio, String ivaCodigoPorcentaje, boolean activo) {

    private static final BigDecimal CIEN = new BigDecimal("100");
    private static final int DECIMALES_DINERO = 2;

    /** Precio más IVA, redondeado como lo hace la factura. */
    public BigDecimal calcularTotal(BigDecimal porcentajeIva) {
        BigDecimal iva = precio.multiply(porcentajeIva).divide(CIEN, DECIMALES_DINERO, RoundingMode.HALF_UP);
        return precio.add(iva).setScale(DECIMALES_DINERO, RoundingMode.HALF_UP);
    }
}
