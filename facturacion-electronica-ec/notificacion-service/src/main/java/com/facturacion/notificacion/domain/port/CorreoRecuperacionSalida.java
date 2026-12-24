package com.facturacion.notificacion.domain.port;

import io.smallrye.mutiny.Uni;

/** Puerto de salida: correo de recuperación de contraseña (SMTP). */
public interface CorreoRecuperacionSalida {

    /**
     * @param destinatario    correo de la cuenta
     * @param nombres         nombres del titular para el saludo ({@code null} o vacío: saludo sin nombre)
     * @param enlace          enlace de un solo uso que abre la pantalla para elegir la contraseña nueva
     * @param vigenciaMinutos cuánto sirve el enlace
     */
    Uni<Void> enviarRecuperacion(String destinatario, String nombres, String enlace, int vigenciaMinutos);

    /** Invitación a una cuenta recién creada por un ADMIN de {@code empresa}: el enlace define la primera contraseña. */
    Uni<Void> enviarInvitacion(String destinatario, String nombres, String empresa, String enlace, int vigenciaMinutos);
}
