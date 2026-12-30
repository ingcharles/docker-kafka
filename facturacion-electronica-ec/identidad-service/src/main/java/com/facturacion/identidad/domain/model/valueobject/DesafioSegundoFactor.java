package com.facturacion.identidad.domain.model.valueobject;

/** Segundo paso pendiente de un inicio de sesión; {@code requiereAlta} si la cuenta aún no configuró su aplicación. */
public record DesafioSegundoFactor(String desafio, boolean requiereAlta) {
}
