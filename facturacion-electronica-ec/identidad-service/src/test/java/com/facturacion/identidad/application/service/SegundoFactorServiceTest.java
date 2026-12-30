package com.facturacion.identidad.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.time.Instant;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import io.smallrye.mutiny.Uni;
import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.limite.ContadorDeUso;
import com.facturacion.commons.limite.Limite;
import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.Uso;
import com.facturacion.identidad.domain.model.entity.SegundoFactor;
import com.facturacion.identidad.domain.model.entity.Usuario;
import com.facturacion.identidad.domain.model.valueobject.DesafioSegundoFactor;
import com.facturacion.identidad.domain.model.valueobject.SesionSegundoFactor;
import com.facturacion.identidad.domain.port.CifradoDeSecretos;
import com.facturacion.identidad.domain.port.EmisorTokens;
import com.facturacion.identidad.domain.repository.SegundoFactorRepository;
import com.facturacion.identidad.domain.repository.UsuarioRepository;
import com.facturacion.identidad.domain.service.CodigoTotp;

class SegundoFactorServiceTest {

    private static final String TOKEN = "token-de-sesion";

    private final Usuario usuario = crearUsuario();
    private final Repositorio repositorio = new Repositorio();
    private boolean habilitado = true;

    @Test
    void testDeberiaEntrarDirectoConElSegundoFactorApagado() {
        habilitado = false;
        repositorio.exigido = true;

        assertEquals(Optional.empty(), exigir());
    }

    @Test
    void testDeberiaEntrarDirectoSiNingunRolLoExigeYNoLoConfiguro() {
        assertEquals(Optional.empty(), exigir());
    }

    @Test
    void testDeberiaPedirElAltaLaPrimeraVezYDespuesSoloElCodigo() {
        repositorio.exigido = true;
        DesafioSegundoFactor desafio = exigir().orElseThrow();
        assertTrue(desafio.requiereAlta());

        SesionSegundoFactor sesion = darDeAlta(desafio.desafio());

        assertEquals(TOKEN, sesion.token());
        assertEquals(3, sesion.codigosRecuperacion().size());
        repositorio.exigido = false;
        assertFalse(exigir().orElseThrow().requiereAlta());
    }

    @Test
    void testDeberiaCambiarElSecretoNoConfirmadoEnElSiguienteInicioDeSesion() {
        repositorio.exigido = true;
        String primero = crearServicio().prepararAlta(exigir().orElseThrow().desafio()).await().indefinitely().secreto();
        String desafio = exigir().orElseThrow().desafio();

        assertNotEquals(primero, crearServicio().prepararAlta(desafio).await().indefinitely().secreto());
    }

    @Test
    void testDeberiaRechazarUnCodigoEquivocadoSinAbrirSesion() {
        repositorio.exigido = true;
        String desafio = exigir().orElseThrow().desafio();
        crearServicio().prepararAlta(desafio).await().indefinitely();

        assertThrows(ErrorNegocioException.class, () -> crearServicio().confirmar(desafio, "000000x").await().indefinitely());
        assertFalse(repositorio.guardado.isActivo());
    }

    @Test
    void testDeberiaUsarCadaCodigoDeRecuperacionUnaSolaVez() {
        repositorio.exigido = true;
        List<String> codigos = darDeAlta(exigir().orElseThrow().desafio()).codigosRecuperacion();

        SesionSegundoFactor sesion = crearServicio().confirmar(exigir().orElseThrow().desafio(), codigos.get(0))
            .await().indefinitely();

        assertEquals(TOKEN, sesion.token());
        assertNull(sesion.codigosRecuperacion());
        String otro = exigir().orElseThrow().desafio();
        assertThrows(ErrorNegocioException.class, () -> crearServicio().confirmar(otro, codigos.get(0)).await().indefinitely());
    }

    @Test
    void testDeberiaRechazarUnDesafioDesconocido() {
        assertThrows(ErrorNegocioException.class, () -> crearServicio().prepararAlta("otro").await().indefinitely());
    }

    private Optional<DesafioSegundoFactor> exigir() {
        return crearServicio().exigir(usuario).await().indefinitely();
    }

    private SesionSegundoFactor darDeAlta(String desafio) {
        crearServicio().prepararAlta(desafio).await().indefinitely();
        String codigo = CodigoTotp.calcularCodigo(repositorio.guardado.getSecretoCifrado(),
            CodigoTotp.calcularPaso(Instant.now()), CodigoTotp.DIGITOS);
        return crearServicio().confirmar(desafio, codigo).await().indefinitely();
    }

    private SegundoFactorService crearServicio() {
        UsuarioRepository usuarios = (UsuarioRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] { UsuarioRepository.class }, (proxy, metodo, argumentos) -> Uni.createFrom().item(usuario));
        EmisorTokens emisor = (EmisorTokens) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] { EmisorTokens.class }, (proxy, metodo, argumentos) -> TOKEN);
        // Sin cifrar: las pruebas leen el secreto guardado para calcular el código.
        CifradoDeSecretos sinCifrar = new CifradoDeSecretos() {
            @Override
            public byte[] cifrar(byte[] datosClaros) {
                return datosClaros;
            }

            @Override
            public byte[] descifrar(byte[] datosCifrados) {
                return datosCifrados;
            }
        };
        LimitadorDeUso limitador = new LimitadorDeUso(new ContadorDeUso() {
            @Override
            public Uni<Uso> consumir(String clave, Duration ventana) {
                return Uni.createFrom().item(new Uso(1, 60));
            }

            @Override
            public Uni<Void> reiniciar(String clave) {
                return Uni.createFrom().voidItem();
            }

            @Override
            public Uni<Long> purgarAnterioresA(Instant limite) {
                return Uni.createFrom().item(0L);
            }
        }, (operacion, ruc) -> Uni.createFrom().item(Optional.of(Limite.NINGUNO)));
        return new SegundoFactorService(repositorio, usuarios, emisor, sinCifrar, texto -> "qr", limitador,
            crearConfiguracion());
    }

    private ConfiguracionSegundoFactor crearConfiguracion() {
        return new ConfiguracionSegundoFactor() {
            @Override
            public boolean habilitado() {
                return habilitado;
            }

            @Override
            public String emisor() {
                return "Pruebas";
            }

            @Override
            public Duration vigenciaDesafio() {
                return Duration.ofMinutes(5);
            }

            @Override
            public int tolerancia() {
                return 1;
            }

            @Override
            public int codigosRecuperacion() {
                return 3;
            }
        };
    }

    private static Usuario crearUsuario() {
        Usuario usuario = new Usuario();
        usuario.setId(UUID.randomUUID());
        usuario.setEmail("ana@ejemplo.com");
        return usuario;
    }

    /** Doble en memoria con un único factor. */
    private static final class Repositorio implements SegundoFactorRepository {

        private final Set<String> codigosSinUsar = new HashSet<>();
        private SegundoFactor guardado;
        private boolean exigido;

        @Override
        public Uni<SegundoFactor> findByUsuarioId(UUID usuarioId) {
            return Uni.createFrom().item(guardado);
        }

        @Override
        public Uni<SegundoFactor> findByDesafio(String huella, Instant ahora) {
            boolean coincide = guardado != null && huella.equals(guardado.getDesafioHuella())
                && guardado.getDesafioVenceEn().isAfter(ahora);
            return Uni.createFrom().item(coincide ? guardado : null);
        }

        @Override
        public Uni<SegundoFactor> guardar(SegundoFactor segundoFactor) {
            guardado = segundoFactor;
            return Uni.createFrom().item(segundoFactor);
        }

        @Override
        public Uni<Integer> cerrarDesafio(UUID id, String huella, Long ultimoPaso, Instant ahora) {
            guardado.setActivo(true);
            guardado.setUltimoPaso(ultimoPaso);
            guardado.setDesafioHuella(null);
            return Uni.createFrom().item(1);
        }

        @Override
        public Uni<Void> reemplazarCodigos(UUID usuarioId, List<String> huellas, Instant ahora) {
            codigosSinUsar.clear();
            codigosSinUsar.addAll(huellas);
            return Uni.createFrom().voidItem();
        }

        @Override
        public Uni<Integer> consumirCodigo(UUID usuarioId, String huella, Instant ahora) {
            return Uni.createFrom().item(codigosSinUsar.remove(huella) ? 1 : 0);
        }

        @Override
        public Uni<Boolean> exigidoPorSusRoles(UUID usuarioId) {
            return Uni.createFrom().item(exigido);
        }
    }
}
