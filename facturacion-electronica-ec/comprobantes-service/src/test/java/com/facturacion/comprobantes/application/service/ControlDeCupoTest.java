package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;
import com.facturacion.comprobantes.domain.repository.EmisorPlanesRepository;

class ControlDeCupoTest {

    private static final String RUC = "1790000000001";
    private static final String RUC_PLATAFORMA = "1791111111001";
    private static final String ESTABLECIMIENTO = "001";

    private final SuscripcionesEnMemoria suscripciones = new SuscripcionesEnMemoria();

    @Test
    void testDeberiaNoExigirPlanConElControlApagado() {
        consumir(false, RUC, UUID.randomUUID());

        assertTrue(suscripciones.consumos.isEmpty());
    }

    @Test
    void testDeberiaDescontarUnComprobanteDelPlan() {
        Suscripcion suscripcion = agregar(2);

        consumir(true, RUC, UUID.randomUUID());

        assertEquals(1, suscripcion.getConsumidos());
        assertEquals(1, suscripcion.calcularDisponibles());
    }

    @Test
    void testDeberiaPasarALaSiguienteSuscripcionCuandoLaPrimeraSeAgota() {
        Suscripcion primera = agregar(1);
        Suscripcion segunda = agregar(1);

        consumir(true, RUC, UUID.randomUUID());
        consumir(true, RUC, UUID.randomUUID());

        assertEquals(1, primera.getConsumidos());
        assertEquals(1, segunda.getConsumidos());
    }

    @Test
    void testDeberiaAdelantarLaRenovacionCuandoSeAcabaElCupoEnCurso() {
        Suscripcion renovacion = agregar(1);
        renovacion.setPeriodicidad(PeriodicidadPlan.MENSUAL);
        renovacion.setVigenteDesde(FechasSri.obtenerHoy().plusDays(10));

        consumir(true, RUC, UUID.randomUUID());

        assertEquals(FechasSri.obtenerHoy(), renovacion.getVigenteDesde());
        assertEquals(PeriodicidadPlan.MENSUAL.calcularFin(FechasSri.obtenerHoy()), renovacion.getVigenteHasta());
        assertEquals(1, renovacion.getConsumidos());
    }

    @Test
    void testDeberiaRechazarLaEmisionSinCupo() {
        agregar(1);
        consumir(true, RUC, UUID.randomUUID());

        assertThrows(ErrorNegocioException.class, () -> consumir(true, RUC, UUID.randomUUID()));
    }

    @Test
    void testDeberiaDejarEmitirSinPlanALaEmpresaQueLosFactura() {
        consumir(true, RUC_PLATAFORMA, UUID.randomUUID());

        assertTrue(suscripciones.consumos.isEmpty());
    }

    @Test
    void testDeberiaDevolverElCupoUnaSolaVez() {
        Suscripcion suscripcion = agregar(5);
        UUID comprobanteId = UUID.randomUUID();
        consumir(true, RUC, comprobanteId);

        esperar(crear(false).devolver(comprobanteId));
        esperar(crear(false).devolver(comprobanteId));

        assertEquals(0, suscripcion.getConsumidos());
    }

    private Suscripcion agregar(Integer cupo) {
        Suscripcion suscripcion = new Suscripcion();
        suscripcion.setId(UUID.randomUUID());
        suscripcion.setComprobantesIncluidos(cupo);
        suscripciones.guardadas.add(suscripcion);
        return suscripcion;
    }

    private void consumir(boolean habilitado, String ruc, UUID comprobanteId) {
        esperar(crear(habilitado).consumir(ruc, ESTABLECIMIENTO, comprobanteId));
    }

    private ControlDeCupo crear(boolean habilitado) {
        EmisorPlanes plataforma = new EmisorPlanes(RUC_PLATAFORMA, "Plataforma", null, "Quito", null, false, false, null,
            false, null, null, null, "1", ESTABLECIMIENTO, "001", null, null);
        EmisorPlanesRepository emisores = new EmisorPlanesRepository() {
            @Override
            public Uni<EmisorPlanes> find() {
                return Uni.createFrom().item(plataforma);
            }

            @Override
            public Uni<EmisorPlanes> guardar(EmisorPlanes emisor) {
                return Uni.createFrom().item(emisor);
            }
        };
        return new ControlDeCupo(suscripciones, emisores, habilitado);
    }

    private static <T> T esperar(Uni<T> uni) {
        return uni.await().atMost(Duration.ofSeconds(5));
    }
}
