package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Base y valor de un impuesto por código y tarifa; las notas de crédito restan. */
public record ImpuestoAgrupado(String codigo, String codigoPorcentaje, BigDecimal tarifa, BigDecimal baseImponible, BigDecimal valor, long comprobantes) {
}
