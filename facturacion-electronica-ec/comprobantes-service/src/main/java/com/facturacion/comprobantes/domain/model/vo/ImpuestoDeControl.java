package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Impuesto de un grupo del control contable (en una retención, el código de porcentaje es su código de retención). */
public record ImpuestoDeControl(String empresa, String tipo, String ambiente, boolean anulado, String codigo, String codigoPorcentaje, BigDecimal base, BigDecimal valor) {
}
