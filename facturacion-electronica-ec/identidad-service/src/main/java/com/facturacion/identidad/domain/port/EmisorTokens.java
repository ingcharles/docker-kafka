package com.facturacion.identidad.domain.port;

import java.time.Instant;
import java.util.Set;
import java.util.UUID;

import com.facturacion.identidad.domain.model.enums.Rol;

/** Puerto de salida: emite los JWT del servicio (sesión de usuario y api-keys). La firma es de infraestructura. */
public interface EmisorTokens {

    String generarTokenSesion(UUID usuarioId, String email);

    /** Sesión que solo sirve para ver el perfil y cambiar la contraseña mientras {@code cambioPendiente}. */
    default String generarTokenSesion(UUID usuarioId, String email, boolean cambioPendiente) {
        return generarTokenSesion(usuarioId, email);
    }

    /** Token de super administrador de la plataforma: sin ruc ni rol, de corta duración. */
    String generarTokenSuperAdmin(UUID usuarioId, String jti, Instant expiracion);

    String generarApiKey(UUID usuarioId, String ruc, Rol rol, String establecimiento, String puntoEmision, String jti,
            Instant expiracion);

    /**
     * Token del navegador: los mismos claims de una api-key más los permisos efectivos del usuario en la empresa
     * ({@code modulo:accion}), con los que cada servicio exige el permiso del módulo al escribir.
     */
    String generarTokenWeb(UUID usuarioId, String ruc, Rol rol, String establecimiento, String puntoEmision,
            Set<String> permisos, String jti, Instant expiracion);
}
