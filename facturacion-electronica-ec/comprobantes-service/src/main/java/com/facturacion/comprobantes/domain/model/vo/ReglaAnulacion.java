package com.facturacion.comprobantes.domain.model.vo;

import java.time.LocalDate;
import java.util.Set;

/**
 * Lo que la normativa vigente pide para anular un tipo de comprobante.
 *
 * @param diaLimite          día del mes siguiente al de emisión; {@code null} si no hay plazo
 * @param requiereAceptacion el receptor debe aceptar la anulación
 * @param feriados           días no laborables que corren el plazo
 */
public record ReglaAnulacion(Integer diaLimite, boolean requiereAceptacion, Set<LocalDate> feriados) {
}
