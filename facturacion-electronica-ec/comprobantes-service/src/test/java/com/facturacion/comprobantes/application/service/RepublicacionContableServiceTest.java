package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.comprobantes.application.event.RepublicarContableCommand;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

class RepublicacionContableServiceTest {

    private static final String RUC = "1790012345001";
    private static final int MAXIMO = 2;

    private final List<EventoSaliente> publicados = new ArrayList<>();
    private final List<Object[]> consultas = new ArrayList<>();
    private List<Comprobante> existentes = List.of();

    private RepublicacionContableService servicio() {
        ComprobanteRepository repositorio = (ComprobanteRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ComprobanteRepository.class}, (proxy, metodo, argumentos) -> {
                if (!"buscarParaRepublicar".equals(metodo.getName())) {
                    throw new UnsupportedOperationException(metodo.getName());
                }
                consultas.add(argumentos);
                int limite = (int) argumentos[4];
                return Uni.createFrom().item(existentes.stream().limit(limite).toList());
            });
        return new RepublicacionContableService(repositorio, evento -> {
            publicados.add(evento);
            return Uni.createFrom().voidItem();
        }, new EventosContables(new ObjectMapper().findAndRegisterModules()), MAXIMO);
    }

    private static Comprobante comprobante(EstadoComprobante estado) {
        Comprobante comprobante = new Comprobante();
        comprobante.setId(UUID.randomUUID());
        comprobante.setTipoComprobante(TipoComprobante.FACTURA);
        comprobante.setEmpresaRuc(RUC);
        comprobante.setAmbiente(AmbienteSri.PRODUCCION);
        comprobante.setEstado(estado);
        comprobante.setFechaEmision(Instant.parse("2026-12-05T15:00:00Z"));
        comprobante.setImporteTotal(BigDecimal.TEN);
        return comprobante;
    }

    private static RepublicarContableCommand porRango(String tipo, String ruc, LocalDate desde, LocalDate hasta) {
        return new RepublicarContableCommand(UUID.randomUUID(), tipo, ruc, desde, hasta, null, "mensajes perdidos", Instant.now());
    }

    private static ResultadoRepublicacion esperar(Uni<ResultadoRepublicacion> uni) {
        return uni.await().atMost(Duration.ofSeconds(5));
    }

    @Test
    void testDeberiaVolverAPublicarLoAutorizadoComoContabilizableYLoAnuladoComoAnulado() {
        existentes = List.of(comprobante(EstadoComprobante.NOTIFICADO), comprobante(EstadoComprobante.ANULADO));

        ResultadoRepublicacion resultado = esperar(servicio().republicar(porRango(
            ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31))));

        assertEquals(ResultadoRepublicacion.PUBLICADA, resultado);
        assertEquals(List.of(ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CONTABILIZABLE,
            ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO), publicados.stream().map(EventoSaliente::eventType).toList());
    }

    @Test
    void testDeberiaPedirElRangoComoDiasDeEcuadorConHastaIncluido() {
        existentes = List.of(comprobante(EstadoComprobante.AUTORIZADO));

        esperar(servicio().republicar(porRango(ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC,
            LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 1))));

        Instant desde = (Instant) consultas.get(0)[2];
        Instant hasta = (Instant) consultas.get(0)[3];
        assertEquals(Duration.ofDays(1), Duration.between(desde, hasta));
        assertEquals(Instant.parse("2026-12-01T05:00:00Z"), desde);
    }

    @Test
    void testDeberiaUsarLosIdsYIgnorarElRangoSiVienenIds() {
        existentes = List.of(comprobante(EstadoComprobante.AUTORIZADO));
        UUID id = existentes.get(0).getId();
        RepublicarContableCommand comando = new RepublicarContableCommand(UUID.randomUUID(),
            ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, null, null, List.of(id), "uno", Instant.now());

        ResultadoRepublicacion resultado = esperar(servicio().republicar(comando));

        assertEquals(ResultadoRepublicacion.PUBLICADA, resultado);
        assertEquals(List.of(id), consultas.get(0)[1]);
        assertNull(consultas.get(0)[2]);
    }

    @Test
    void testDeberiaDecirQueNoHabiaComprobantesSinPublicarNada() {
        ResultadoRepublicacion resultado = esperar(servicio().republicar(porRango(
            ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 2))));

        assertEquals(ResultadoRepublicacion.SIN_COMPROBANTES, resultado);
        assertEquals(0, publicados.size());
    }

    @Test
    void testDeberiaRechazarUnComandoQueSuperaElMaximoSinPublicarNada() {
        existentes = List.of(comprobante(EstadoComprobante.AUTORIZADO), comprobante(EstadoComprobante.AUTORIZADO),
            comprobante(EstadoComprobante.AUTORIZADO));

        ResultadoRepublicacion resultado = esperar(servicio().republicar(porRango(
            ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31))));

        assertEquals(ResultadoRepublicacion.RECHAZADA, resultado);
        assertEquals(0, publicados.size());
        assertEquals(MAXIMO + 1, consultas.get(0)[4]);
    }

    @Test
    void testDeberiaRechazarUnComandoIncompletoOInvalido() {
        RepublicacionContableService servicio = servicio();
        LocalDate dia = LocalDate.of(2026, 12, 1);

        assertNotNull(servicio.obtenerMotivoDeRechazo(porRango("OTRO", RUC, dia, dia)));
        assertNotNull(servicio.obtenerMotivoDeRechazo(porRango(ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, " ", dia, dia)));
        assertNotNull(servicio.obtenerMotivoDeRechazo(porRango(ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, null, dia)));
        assertNotNull(servicio.obtenerMotivoDeRechazo(porRango(ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, dia,
            dia.minusDays(1))));
        assertNull(servicio.obtenerMotivoDeRechazo(porRango(ConstantesMensajeria.COMANDO_REPUBLICAR_CONTABLE, RUC, dia, dia)));
        assertEquals(0, consultas.size());
    }
}
