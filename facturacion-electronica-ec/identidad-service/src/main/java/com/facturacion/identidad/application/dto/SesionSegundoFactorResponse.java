package com.facturacion.identidad.application.dto;

import java.util.List;

/** Token de sesión; {@code codigosRecuperacion} solo viene al configurar el segundo factor y no se vuelve a mostrar. */
public record SesionSegundoFactorResponse(String token, List<String> codigosRecuperacion) {
}
