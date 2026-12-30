package com.facturacion.firma.application.dto;

/**
 * Cómo se ve la aplicación para una empresa: el código de su color principal ({@code null} si usa el de la plataforma) y
 * su logo como URL de datos ({@code null} si no tiene).
 */
public record AparienciaResponse(String claseColor, String logo) {
}
