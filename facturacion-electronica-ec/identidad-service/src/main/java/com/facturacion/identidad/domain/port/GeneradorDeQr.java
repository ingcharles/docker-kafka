package com.facturacion.identidad.domain.port;

public interface GeneradorDeQr {

    /** El texto como código QR, en una imagen lista para {@code <img src>} ({@code data:...}). */
    String generar(String texto);
}
