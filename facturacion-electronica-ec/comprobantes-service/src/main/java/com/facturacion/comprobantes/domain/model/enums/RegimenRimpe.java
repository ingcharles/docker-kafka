package com.facturacion.comprobantes.domain.model.enums;

/** Régimen RIMPE del emisor (Anexo 22 de la ficha técnica del SRI). Su leyenda sale del catálogo {@code regimen_rimpe}. */
public enum RegimenRimpe {

    RIMPE,
    NEGOCIO_POPULAR;

    /** El régimen de un texto ({@code RIMPE} o {@code NEGOCIO_POPULAR}); {@code null} si viene vacío (no es RIMPE). */
    public static RegimenRimpe desde(String codigo) {
        return codigo == null || codigo.isBlank() ? null : valueOf(codigo.trim());
    }
}
