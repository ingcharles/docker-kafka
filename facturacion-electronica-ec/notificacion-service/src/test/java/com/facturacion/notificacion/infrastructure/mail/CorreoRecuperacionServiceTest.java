package com.facturacion.notificacion.infrastructure.mail;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;

import io.quarkus.mailer.Mail;
import io.quarkus.mailer.reactive.ReactiveMailer;
import io.smallrye.mutiny.TimeoutException;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.security.MensajeRecuperacionPassword;
import com.facturacion.notificacion.application.service.RecuperacionPasswordNotificador;
import com.facturacion.notificacion.domain.port.CorreoRecuperacionSalida;

/** El correo de recuperación: asunto, HTML escapado con alternativa en texto, enlace con el token y plazo de envío. */
class CorreoRecuperacionServiceTest {

    private static final String ENLACE = "http://localhost:4200/recuperar-password?token=abc_DEF-123";
    private final List<Mail> enviados = new ArrayList<>();

    private CorreoRecuperacionService servicio(boolean contesta) {
        ReactiveMailer mailer = (ReactiveMailer) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ReactiveMailer.class}, (proxy, metodo, argumentos) -> {
                for (Object mail : (Mail[]) argumentos[0]) {
                    enviados.add((Mail) mail);
                }
                return contesta ? Uni.createFrom().voidItem() : Uni.createFrom().nothing();
            });
        return new CorreoRecuperacionService(mailer, new LimitadorDeCorreo(0), MotorPlantillasDePrueba.crear(),
            Duration.ofMillis(200));
    }

    @Test
    void testDeberiaArmarElCorreoConElEnlaceElPlazoYLaAlternativaEnTexto() {
        servicio(true).enviarRecuperacion("ana@mail.com", "Ana", ENLACE, 30).await().indefinitely();

        Mail correo = enviados.get(0);
        assertEquals(List.of("ana@mail.com"), correo.getTo());
        assertEquals(CorreoRecuperacionService.ASUNTO, correo.getSubject());
        assertTrue(correo.getHtml().contains("href=\"" + ENLACE + "\""), correo.getHtml());
        assertTrue(correo.getHtml().contains("vence en 30 minutos"), correo.getHtml());
        assertTrue(correo.getText().contains(ENLACE), correo.getText());
        assertTrue(correo.getText().startsWith("Hola Ana,"), correo.getText());
    }

    @Test
    void testDeberiaEscaparLosNombresEnElHtmlYSaludarSinNombreSiNoHay() {
        servicio(true).enviarRecuperacion("a@mail.com", "<b>Ana</b>", ENLACE, 5).await().indefinitely();
        servicio(true).enviarRecuperacion("b@mail.com", "  ", ENLACE, 5).await().indefinitely();

        assertFalse(enviados.get(0).getHtml().contains("<b>Ana</b>"), enviados.get(0).getHtml());
        assertTrue(enviados.get(1).getText().startsWith("Hola,"), enviados.get(1).getText());
    }

    @Test
    void testDeberiaFallarSiElSmtpNoContestaDentroDelPlazo() {
        assertThrows(TimeoutException.class,
            () -> servicio(false).enviarRecuperacion("ana@mail.com", "Ana", ENLACE, 30).await().indefinitely());
    }

    @Test
    void testDeberiaArmarElEnlaceCodificandoElTokenYRespetandoUnaUrlConParametros() {
        assertEquals("http://x/y?token=a%2Bb%2Fc", RecuperacionPasswordNotificador.armarEnlace("http://x/y", "a+b/c"));
        assertEquals("http://x/y?lang=es&token=t", RecuperacionPasswordNotificador.armarEnlace("http://x/y?lang=es", "t"));
    }

    @Test
    void testDeberiaRegistrarElFalloDelCorreoSinPropagarloParaNoReintentarEnKafka() {
        AtomicReference<String> destinatario = new AtomicReference<>();
        CorreoRecuperacionSalida roto = new CorreoRecuperacionSalida() {
            @Override
            public Uni<Void> enviarRecuperacion(String para, String nombres, String enlace, int minutos) {
                destinatario.set(para);
                return Uni.createFrom().failure(new IllegalStateException("smtp caido"));
            }

            @Override
            public Uni<Void> enviarInvitacion(String para, String nombres, String empresa, String enlace, int minutos) {
                return enviarRecuperacion(para, nombres, enlace, minutos);
            }
        };
        RecuperacionPasswordNotificador notificador = new RecuperacionPasswordNotificador(roto, "http://x/y");

        notificador.enviar(new MensajeRecuperacionPassword("e-1", "ana@mail.com", "Ana", "tok", 30)).await().indefinitely();

        assertEquals("ana@mail.com", destinatario.get());
    }
}
