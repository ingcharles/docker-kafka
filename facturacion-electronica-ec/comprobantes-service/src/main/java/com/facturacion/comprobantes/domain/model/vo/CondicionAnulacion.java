package com.facturacion.comprobantes.domain.model.vo;

import java.time.LocalDate;

/**
 * Si un comprobante se puede anular y con qué condiciones.
 *
 * @param permitida          {@code false} si la norma prohíbe anularlo
 * @param motivo             por qué no se permite; {@code null} si se permite
 * @param fechaLimite        último día para anularlo ante el SRI; {@code null} si no hay plazo
 * @param requiereAceptacion el receptor debe aceptar la anulación
 */
public record CondicionAnulacion(boolean permitida, String motivo, LocalDate fechaLimite, boolean requiereAceptacion) {
}
