package com.facturacion.identidad.domain.model.valueobject;

import java.util.List;

/** Sesión abierta tras el segundo paso; los códigos de recuperación solo vienen en el alta. */
public record SesionSegundoFactor(String token, List<String> codigosRecuperacion) {
}
