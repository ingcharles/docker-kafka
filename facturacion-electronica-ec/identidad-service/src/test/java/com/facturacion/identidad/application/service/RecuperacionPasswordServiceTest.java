package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.security.MensajeRecuperacionPassword;
import com.facturacion.identidad.application.dto.RestablecerPasswordRequest;
import com.facturacion.identidad.domain.model.entity.RecuperacionPassword;
import com.facturacion.identidad.domain.model.entity.Usuario;
import com.facturacion.identidad.domain.port.HashDeContrasena;
import com.facturacion.identidad.domain.port.RecuperacionPasswordPublicador;
import com.facturacion.identidad.domain.repository.RecuperacionPasswordRepository;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

class RecuperacionPasswordServiceTest {

    private static final Duration VIGENCIA = Duration.ofMinutes(30);
    private static final Duration INTERVALO = Duration.ofMinutes(1);
    private static final Duration INVITACION = Duration.ofHours(72);

    private final Usuario usuario = crearUsuario("ana@mail.com", true);
    private final List<RecuperacionPassword> guardadas = new ArrayList<>();
    private final List<UUID> invalidadosDe = new ArrayList<>();
    private final List<MensajeRecuperacionPassword> publicados = new ArrayList<>();
    private Instant ultimaCreacion;
    private int filasAlMarcarUsada = 1;

    private static Usuario crearUsuario(String email, boolean activo) {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setEmail(email);
        usuario.setNombres("Ana");
        usuario.setActivo(activo);
        usuario.setPasswordHash("hash-viejo");
        return usuario;
    }

    private UsuarioRepository usuarios(Usuario existente) {
        return (UsuarioRepository) Proxy.newProxyInstance(getClass().getClassLoader(), new Class<?>[] { UsuarioRepository.class },
            (proxy, metodo, argumentos) -> switch (metodo.getName()) {
                case "findByEmail" -> Uni.createFrom().item(existente != null && existente.getEmail().equals(argumentos[0]) ? existente : null);
                case "findById" -> Uni.createFrom().item(existente);
                case "update" -> Uni.createFrom().item((Usuario) argumentos[0]);
                default -> throw new UnsupportedOperationException(metodo.getName());
            });
    }

    private RecuperacionPasswordRepository recuperaciones(RecuperacionPassword paraBuscar) {
        return new RecuperacionPasswordRepository() {
            @Override
            public Uni<RecuperacionPassword> persist(RecuperacionPassword recuperacion) {
                guardadas.add(recuperacion);
                return Uni.createFrom().item(recuperacion);
            }

            @Override
            public Uni<RecuperacionPassword> findByTokenHash(String tokenHash) {
                return Uni.createFrom().item(paraBuscar != null && paraBuscar.getTokenHash().equals(tokenHash) ? paraBuscar : null);
            }

            @Override
            public Uni<Instant> findUltimaCreacion(UUID usuarioId) {
                return Uni.createFrom().item(ultimaCreacion);
            }

            @Override
            public Uni<Integer> marcarUsada(UUID id, Instant ahora) {
                return Uni.createFrom().item(filasAlMarcarUsada);
            }

            @Override
            public Uni<Integer> invalidarVigentes(UUID usuarioId, Instant ahora) {
                invalidadosDe.add(usuarioId);
                return Uni.createFrom().item(0);
            }
        };
    }

    private RecuperacionPasswordService servicioConKafkaCaido(Usuario existente) {
        RecuperacionPasswordPublicador caido = mensaje -> Uni.createFrom().failure(new IllegalStateException("kafka caído"));
        return new RecuperacionPasswordService(usuarios(existente), recuperaciones(null), new HashDeContrasena() {
            
            public Uni<String> generar(String password) {
                return Uni.createFrom().item("hash:" + password);
            }

            
            public Uni<Boolean> verificar(String password, String hashGuardado) {
                return Uni.createFrom().item(true);
            }
        }, caido, VIGENCIA, INTERVALO, INVITACION);
    }

    private RecuperacionPasswordService servicio(Usuario existente, RecuperacionPassword paraBuscar) {
        HashDeContrasena hash = new HashDeContrasena() {
            @Override
            public Uni<String> generar(String password) {
                return Uni.createFrom().item("hash:" + password);
            }

            @Override
            public Uni<Boolean> verificar(String password, String hashGuardado) {
                return Uni.createFrom().item(("hash:" + password).equals(hashGuardado));
            }
        };
        RecuperacionPasswordPublicador publicador = mensaje -> {
            publicados.add(mensaje);
            return Uni.createFrom().voidItem();
        };
        return new RecuperacionPasswordService(usuarios(existente), recuperaciones(paraBuscar), hash, publicador, VIGENCIA, INTERVALO, INVITACION);
    }

    private RecuperacionPassword recuperacionDe(String token, Instant expiraEn, Instant usadoEn) {
        return new RecuperacionPassword(UUID.randomUUID(), usuario.getId(), RecuperacionPasswordService.calcularHash(token),
            Instant.now().minusSeconds(60), expiraEn, usadoEn);
    }

    @Test
    void testDeberiaCrearElTokenGuardarSoloSuHashYPublicarElCorreo() {
        servicio(usuario, null).solicitar("  ANA@mail.com ").await().indefinitely();

        assertEquals(1, guardadas.size());
        assertEquals(1, publicados.size());
        MensajeRecuperacionPassword mensaje = publicados.get(0);
        assertEquals("ana@mail.com", mensaje.email());
        assertEquals(30, mensaje.vigenciaMinutos());
        assertNotEquals(mensaje.token(), guardadas.get(0).getTokenHash());
        assertEquals(RecuperacionPasswordService.calcularHash(mensaje.token()), guardadas.get(0).getTokenHash());
        assertEquals(List.of(usuario.getId()), invalidadosDe);
        assertTrue(guardadas.get(0).getExpiraEn().isAfter(Instant.now().plus(Duration.ofMinutes(29))));
    }

    @Test
    void testDeberiaResponderIgualAunqueKafkaNoAcepteElMensajeParaNoRevelarQueLaCuentaExiste() {
        servicioConKafkaCaido(usuario).solicitar("ana@mail.com").await().indefinitely();

        assertEquals(1, guardadas.size());
    }

    @Test
    void testDeberiaResponderIgualYNoPublicarNadaSiElCorreoNoTieneCuentaOEstaInactiva() {
        servicio(null, null).solicitar("nadie@mail.com").await().indefinitely();
        servicio(crearUsuario("baja@mail.com", false), null).solicitar("baja@mail.com").await().indefinitely();

        assertTrue(guardadas.isEmpty());
        assertTrue(publicados.isEmpty());
    }

    @Test
    void testDeberiaIgnorarUnaSolicitudDentroDelIntervaloMinimo() {
        ultimaCreacion = Instant.now().minusSeconds(10);

        servicio(usuario, null).solicitar("ana@mail.com").await().indefinitely();

        assertTrue(publicados.isEmpty());
        assertTrue(guardadas.isEmpty());
    }

    @Test
    void testDeberiaGenerarTokensDistintosYDificilesDeAdivinar() {
        String primero = RecuperacionPasswordService.generarToken();

        assertNotEquals(primero, RecuperacionPasswordService.generarToken());
        assertTrue(primero.length() >= 43, primero);
        assertTrue(primero.matches("[A-Za-z0-9_-]+"), primero);
    }

    @Test
    void testDeberiaCambiarLaContrasenaConUnTokenVigenteEInvalidarLosDemas() {
        RecuperacionPassword recuperacion = recuperacionDe("token-bueno", Instant.now().plusSeconds(600), null);

        servicio(usuario, recuperacion).restablecer(new RestablecerPasswordRequest(" token-bueno ", "ClaveNueva1")).await().indefinitely();

        assertEquals("hash:ClaveNueva1", usuario.getPasswordHash());
        assertNotNull(usuario.getActualizadoEn());
        assertEquals(List.of(usuario.getId()), invalidadosDe);
    }

    @Test
    void testDeberiaRechazarUnTokenDesconocidoVencidoOYaUsado() {
        List<RecuperacionPassword> malas = List.of(
            recuperacionDe("vencido", Instant.now().minusSeconds(1), null),
            recuperacionDe("usado", Instant.now().plusSeconds(600), Instant.now().minusSeconds(5)));

        for (RecuperacionPassword mala : malas) {
            String token = mala.getUsadoEn() == null ? "vencido" : "usado";
            ErrorNegocioException error = assertThrows(ErrorNegocioException.class, () -> servicio(usuario, mala)
                .restablecer(new RestablecerPasswordRequest(token, "ClaveNueva1")).await().indefinitely());
            assertEquals(IdentidadError.RECUPERACION_TOKEN_INVALIDO, error.getCodigo());
        }
        ErrorNegocioException desconocido = assertThrows(ErrorNegocioException.class, () -> servicio(usuario, null)
            .restablecer(new RestablecerPasswordRequest("no-existe", "ClaveNueva1")).await().indefinitely());
        assertEquals(IdentidadError.RECUPERACION_TOKEN_INVALIDO, desconocido.getCodigo());
        assertEquals("hash-viejo", usuario.getPasswordHash());
    }

    @Test
    void testDeberiaPermitirUnSoloUsoAunqueLleguenDosPeticionesAlMismoTiempo() {
        RecuperacionPassword recuperacion = recuperacionDe("token-bueno", Instant.now().plusSeconds(600), null);
        filasAlMarcarUsada = 0; // la otra petición lo marcó primero

        assertThrows(ErrorNegocioException.class, () -> servicio(usuario, recuperacion)
            .restablecer(new RestablecerPasswordRequest("token-bueno", "ClaveNueva1")).await().indefinitely());
        assertFalse("hash:ClaveNueva1".equals(usuario.getPasswordHash()));
    }

    @Test
    void testDeberiaInvitarSinEsperarElIntervaloYConLaVigenciaDeInvitacion() {
        ultimaCreacion = Instant.now();

        servicio(usuario, null).invitar(usuario, "Mi Empresa").await().indefinitely();

        assertEquals("Mi Empresa", publicados.get(0).empresa());
        assertEquals((int) INVITACION.toMinutes(), publicados.get(0).vigenciaMinutos());
        assertEquals(1, guardadas.size());
    }
}
