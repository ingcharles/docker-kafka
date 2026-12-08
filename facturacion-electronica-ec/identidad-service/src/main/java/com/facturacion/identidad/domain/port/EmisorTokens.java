package com.facturacion.identidad.domain.port;

import java.time.Instant;
import java.util.UUID;

import com.facturacion.identidad.domain.model.enums.Rol;

/** Puerto de salida: emite los JWT del servicio (sesión de usuario y api-keys). La firma es de infraestructura. */
public interface EmisorTokens {

    String generarTokenSesion(UUID usuarioId, String email);

    /** Token de super administrador de la plataforma: sin ruc ni rol, de corta duración. */
    String generarTokenSuperAdmin(UUID usuarioId, String jti, Instant expiracion);

    String generarApiKey(UUID usuarioId, String ruc, Rol rol, String establecimiento, String puntoEmision, String jti,
            Instant expiracion);
}
