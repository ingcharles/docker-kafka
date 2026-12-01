package com.facturacion.orquestacion.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;

import com.facturacion.orquestacion.application.event.NotificacionResultadoEventMessage;
import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.shared.constant.ConstantesMensajeria;

/** El reenvío masivo manda a reenviar solo las sagas en NOTIFICACION_FALLIDA de la empresa, y una sola vez cada una. */
class SagaReenvioMasivoTest {

    private static final String RUC = "1722039953001";

    private final SagaInventarioTest.FakeSagas sagas = new SagaInventarioTest.FakeSagas();
    private final SagaInventarioTest.FakePasos pasos = new SagaInventarioTest.FakePasos();
    private final SagaInventarioTest.FakeSalientes salientes = new SagaInventarioTest.FakeSalientes();
    private final SagaInventarioTest.FakeInbox inbox = new SagaInventarioTest.FakeInbox();
    private final ObjectMapper mapper = new ObjectMapper().registerModule(new JavaTimeModule());
    private final OrquestadorSagaService servicio =
        new OrquestadorSagaService(sagas, pasos, salientes, inbox, mapper, false);

    private UUID saga(String ruc, EstadoSaga estado) {
        UUID id = UUID.randomUUID();
        InstanciaSaga saga = InstanciaSaga.iniciar(id, ruc, "1".repeat(49), "PRUEBAS", true);
        saga.setState(estado);
        sagas.persist(saga).await().atMost(Duration.ofSeconds(5));
        return id;
    }

    private int reenviar(String ruc, int limite) {
        return servicio.reenviarNotificacionesFallidas(ruc, limite).await().atMost(Duration.ofSeconds(5));
    }

    @Test
    void testDeberiaReenviarSoloLasFallidasDeLaEmpresaYPonerlasAEsperarLaNotificacion() {
        UUID fallida1 = saga(RUC, EstadoSaga.NOTIFICACION_FALLIDA);
        UUID fallida2 = saga(RUC, EstadoSaga.NOTIFICACION_FALLIDA);
        UUID notificada = saga(RUC, EstadoSaga.NOTIFICADO);
        UUID deOtraEmpresa = saga("0190072002001", EstadoSaga.NOTIFICACION_FALLIDA);

        int solicitados = reenviar(RUC, 100);

        assertEquals(2, solicitados);
        assertEquals(EstadoSaga.AUTORIZADO, sagas.estado(fallida1));
        assertEquals(EstadoSaga.AUTORIZADO, sagas.estado(fallida2));
        assertEquals(EstadoSaga.NOTIFICADO, sagas.estado(notificada));
        assertEquals(EstadoSaga.NOTIFICACION_FALLIDA, sagas.estado(deOtraEmpresa));
        assertEquals(2, salientes.eventos.size());
        assertTrue(salientes.eventos.stream().allMatch(evento -> evento.topic().equals(ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC)
            && evento.payload().contains("\"tipoComando\":\"" + ConstantesMensajeria.COMANDO_REENVIAR_NOTIFICACION + "\"")));
    }

    @Test
    void testDeberiaNoReenviarEnUnaSegundaLlamadaLasQueYaSeMandaron() {
        saga(RUC, EstadoSaga.NOTIFICACION_FALLIDA);

        assertEquals(1, reenviar(RUC, 100));
        assertEquals(0, reenviar(RUC, 100));
        assertEquals(1, salientes.eventos.size());
    }

    @Test
    void testDeberiaAcotarElLoteConElLimiteYReenviarElRestoEnLaSiguienteLlamada() {
        for (int indice = 0; indice < 3; indice++) {
            saga(RUC, EstadoSaga.NOTIFICACION_FALLIDA);
        }

        assertEquals(2, reenviar(RUC, 2));
        assertEquals(1, reenviar(RUC, 2));
        assertEquals(0, reenviar(RUC, 2));
    }

    private void resultadoDeNotificacion(UUID id, String tipo, String motivo) {
        servicio.procesarEventoNotificacion(new NotificacionResultadoEventMessage(UUID.randomUUID(), id, tipo, "x", motivo,
            Instant.now())).await().atMost(Duration.ofSeconds(5));
    }

    @Test
    void testDeberiaPasarLaSagaANotificadoYBorrarElMotivoDelFalloSiElReenvioSaleBien() {
        UUID id = saga(RUC, EstadoSaga.NOTIFICACION_FALLIDA);
        sagas.get(id).setFailureReason("ClosedChannelException");

        resultadoDeNotificacion(id, ConstantesMensajeria.EVENT_TYPE_NOTIFICACION_ENVIADA, null);

        assertEquals(EstadoSaga.NOTIFICADO, sagas.estado(id));
        assertEquals(null, sagas.get(id).getFailureReason());
    }

    @Test
    void testDeberiaVolverANotificacionFallidaSiElReenvioFallaOtraVez() {
        UUID id = saga(RUC, EstadoSaga.AUTORIZADO);

        resultadoDeNotificacion(id, ConstantesMensajeria.EVENT_TYPE_NOTIFICACION_FALLIDA, "socket closed");

        assertEquals(EstadoSaga.NOTIFICACION_FALLIDA, sagas.estado(id));
    }
}
