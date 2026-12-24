package com.facturacion.notificacion.infrastructure.mail;

import java.time.Duration;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.reactive.ReactiveMailer;
import io.quarkus.qute.Engine;
import io.smallrye.mutiny.Uni;

import com.facturacion.notificacion.domain.port.CorreoRecuperacionSalida;

/**
 * Envía el correo de "olvidé mi contraseña": asunto fijo y cuerpo HTML con alternativa en texto plano, armados con las
 * plantillas {@code correo/recuperacion-password.html} y {@code .txt} (Qute escapa los valores del HTML). Pasa por el
 * mismo {@link LimitadorDeCorreo} que los comprobantes.
 */
@ApplicationScoped
public class CorreoRecuperacionService implements CorreoRecuperacionSalida {

    static final String ASUNTO = "Recupera tu contraseña";
    private static final String PLANTILLA_HTML = "correo/recuperacion-password.html";
    private static final String PLANTILLA_TEXTO = "correo/recuperacion-password.txt";
    static final String ASUNTO_INVITACION = "Tu cuenta nueva: cambia la contraseña";
    private static final String PLANTILLA_INVITACION_HTML = "correo/invitacion-cuenta.html";
    private static final String PLANTILLA_INVITACION_TEXTO = "correo/invitacion-cuenta.txt";
    private static final String DATO_EMPRESA = "empresa";
    private static final String DATO_HORAS = "horas";
    private static final int MINUTOS_POR_HORA = 60;
    private static final String DATO_NOMBRE = "nombre";
    private static final String DATO_ENLACE = "enlace";
    private static final String DATO_MINUTOS = "minutos";

    private final ReactiveMailer mailer;
    private final LimitadorDeCorreo limitador;
    private final Engine engine;
    private final Duration timeoutEnvio;

    @Inject
    public CorreoRecuperacionService(ReactiveMailer mailer, LimitadorDeCorreo limitador, Engine engine,
            @ConfigProperty(name = "notificacion.correo.timeout") Duration timeoutEnvio) {
        this.mailer = mailer;
        this.limitador = limitador;
        this.engine = engine;
        this.timeoutEnvio = timeoutEnvio;
    }

    @Override
    public Uni<Void> enviarRecuperacion(String destinatario, String nombres, String enlace, int vigenciaMinutos) {
        Mail correo = armarCorreo(destinatario, nombres, enlace, vigenciaMinutos);
        return enviar(correo);
    }

    @Override
    public Uni<Void> enviarInvitacion(String destinatario, String nombres, String empresa, String enlace,
            int vigenciaMinutos) {
        return enviar(armarInvitacion(destinatario, nombres, empresa, enlace, vigenciaMinutos));
    }

    private Uni<Void> enviar(Mail correo) {
        return limitador.esperarTurno().chain(() -> mailer.send(correo).ifNoItem().after(timeoutEnvio).fail());
    }

    Mail armarInvitacion(String destinatario, String nombres, String empresa, String enlace, int vigenciaMinutos) {
        String nombre = nombres == null || nombres.isBlank() ? null : nombres.trim();
        int horas = vigenciaMinutos / MINUTOS_POR_HORA;
        String html = engine.getTemplate(PLANTILLA_INVITACION_HTML).data(DATO_NOMBRE, nombre).data(DATO_EMPRESA, empresa)
            .data(DATO_ENLACE, enlace).data(DATO_HORAS, horas).render();
        String texto = engine.getTemplate(PLANTILLA_INVITACION_TEXTO).data(DATO_NOMBRE, nombre).data(DATO_EMPRESA, empresa)
            .data(DATO_ENLACE, enlace).data(DATO_HORAS, horas).render();
        return new Mail().addTo(destinatario).setSubject(ASUNTO_INVITACION).setHtml(html).setText(texto);
    }

    Mail armarCorreo(String destinatario, String nombres, String enlace, int vigenciaMinutos) {
        String nombre = nombres == null || nombres.isBlank() ? null : nombres.trim();
        String html = engine.getTemplate(PLANTILLA_HTML).data(DATO_NOMBRE, nombre).data(DATO_ENLACE, enlace)
            .data(DATO_MINUTOS, vigenciaMinutos).render();
        String texto = engine.getTemplate(PLANTILLA_TEXTO).data(DATO_NOMBRE, nombre).data(DATO_ENLACE, enlace)
            .data(DATO_MINUTOS, vigenciaMinutos).render();
        return new Mail().addTo(destinatario).setSubject(ASUNTO).setHtml(html).setText(texto);
    }
}
