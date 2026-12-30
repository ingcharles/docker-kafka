package com.facturacion.identidad.application.dto;

/** Secreto para escribirlo a mano, la dirección {@code otpauth://} y esa dirección como imagen de un código QR. */
public record AltaSegundoFactorResponse(String secreto, String uri, String codigoQr) {
}
