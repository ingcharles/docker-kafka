package com.facturacion.identidad.domain.port;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.security.MensajeRecuperacionPassword;

/** Pide a notificacion-service que envíe el correo de recuperación de contraseña. */
public interface RecuperacionPasswordPublicador {

    /** Completa cuando el broker confirmó el mensaje; si no llega a tiempo, falla (el usuario puede volver a pedirlo). */
    Uni<Void> publicar(MensajeRecuperacionPassword mensaje);
}
