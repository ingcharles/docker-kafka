package com.facturacion.notificacion.application.service;

import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.security.MensajeRecuperacionPassword;
import com.facturacion.notificacion.domain.port.CorreoRecuperacionSalida;
import com.facturacion.notificacion.shared.error.CodigoLog;

/**
 * Envía el correo de recuperación de contraseña que pide identidad-service. El enlace apunta a la pantalla del frontend
 * ({@code notificacion.recuperacion.url-base}) con el token en el parámetro {@code token}. Si el envío falla no se
 * reintenta: el token sigue vigente solo unos minutos y el usuario puede volver a pedir el correo; queda el log con el
 * motivo (sin correo ni token).
 */
@ApplicationScoped
public class RecuperacionPasswordNotificador {

    private static final Logger LOG = Logger.getLogger(RecuperacionPasswordNotificador.class);
    private static final String PARAMETRO_TOKEN = "token";
    private static final String CONTEXTO_EVENTO = "eventId=";

    private final CorreoRecuperacionSalida correo;
    private final String urlBase;

    @Inject
    public RecuperacionPasswordNotificador(CorreoRecuperacionSalida correo,
            @ConfigProperty(name = "notificacion.recuperacion.url-base") String urlBase) {
        this.correo = correo;
        this.urlBase = urlBase;
    }

    /** Siempre completa: un fallo del SMTP se registra y no vuelve a Kafka. */
    public Uni<Void> enviar(MensajeRecuperacionPassword mensaje) {
        String enlace = armarEnlace(urlBase, mensaje.token());
        Uni<Void> envio = mensaje.empresa() == null
            ? correo.enviarRecuperacion(mensaje.email(), mensaje.nombres(), enlace, mensaje.vigenciaMinutos())
            : correo.enviarInvitacion(mensaje.email(), mensaje.nombres(), mensaje.empresa(), enlace, mensaje.vigenciaMinutos());
        return envio
            .onItem().invoke(() -> LogCodificado.info(LOG, CodigoLog.RECUPERACION_ENVIADA, CONTEXTO_EVENTO + mensaje.eventId()))
            .onFailure().recoverWithUni(causa -> {
                LogCodificado.error(LOG, causa, CodigoLog.RECUPERACION_FALLIDA, CONTEXTO_EVENTO + mensaje.eventId());
                return Uni.createFrom().voidItem();
            });
    }

    public static String armarEnlace(String urlBase, String token) {
        String separador = urlBase.contains("?") ? "&" : "?";
        return urlBase + separador + PARAMETRO_TOKEN + "=" + URLEncoder.encode(token, StandardCharsets.UTF_8);
    }
}
