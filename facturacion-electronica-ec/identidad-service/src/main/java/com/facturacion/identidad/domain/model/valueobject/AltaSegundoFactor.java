package com.facturacion.identidad.domain.model.valueobject;

/** Lo que necesita la aplicación de autenticación: el secreto para escribirlo a mano y el mismo en un código QR. */
public record AltaSegundoFactor(String secreto, String uri, String codigoQr) {
}
