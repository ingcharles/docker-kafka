package com.facturacion.comprobantes.domain.model.vo;

import java.math.BigDecimal;

/** Totales de un grupo (empresa, tipo, ambiente), emitido o anulado, para el control contable de un día. */
public record TotalControl(String empresa, String tipo, String ambiente, boolean anulado, long cantidad, BigDecimal subtotal, BigDecimal total) {
}
