package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Duration;
import java.time.LocalDate;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;
import com.facturacion.comprobantes.domain.repository.EmisorPlanesRepository;

class ControlDeCupoTest {

    private static final String RUC = "1790000000001";
    private static final String OTRO_RUC = "1792222222001";
    private static final String RUC_PLATAFORMA = "1791111111001";
    private static final String MATRIZ = "001";
    private static final String SUCURSAL = "002";
    private static final LocalDate HOY = FechasSri.obtenerHoy();

    private final SuscripcionesEnMemoria suscripciones = new SuscripcionesEnMemoria();

    private static <T> T esperar(Uni<T> uni) {
        return uni.await().atMost(Duration.ofSeconds(5));
    }

    private static EmisorPlanesRepository crearEmisores() {
        EmisorPlanes plataforma = new EmisorPlanes(RUC_PLATAFORMA, "Plataforma", null, "Quito", null, false, false, null,
            false, null, null, null, "PRUEBAS", MATRIZ, MATRIZ, null, null);
        return new EmisorPlanesRepository() {
            @Override
            public Uni<EmisorPlanes> find() {
                return Uni.createFrom().item(plataforma);
            }

            @Override
            public Uni<EmisorPlanes> guardar(EmisorPlanes emisor) {
                return Uni.createFrom().item(emisor);
            }
        };
    }

    private ControlDeCupo crearControl(boolean habilitado) {
        return new ControlDeCupo(suscripciones, crearEmisores(), habilitado);
    }

    private void consumir(String establecimiento, UUID comprobanteId) {
        esperar(crearControl(true).consumir(RUC, establecimiento, comprobanteId));
    }

    private void consumir() {
        consumir(MATRIZ, UUID.randomUUID());
    }

    private void devolver(UUID comprobanteId) {
        esperar(crearControl(false).devolver(comprobanteId));
    }

    /** Una suscripción activa, mensual y en curso de {@link #RUC}, para toda la empresa. */
    private Suscripcion agregar(Integer cupo) {
        Suscripcion suscripcion = new Suscripcion();
        suscripcion.setId(UUID.randomUUID());
        suscripcion.setRuc(RUC);
        suscripcion.setPeriodicidad(PeriodicidadPlan.MENSUAL);
        suscripcion.setComprobantesIncluidos(cupo);
        suscripcion.setEstado(EstadoSuscripcion.ACTIVA);
        suscripcion.setVigenteDesde(HOY.minusDays(1));
        suscripcion.setVigenteHasta(HOY.plusDays(20));
        suscripciones.guardadas.add(suscripcion);
        return suscripcion;
    }

    private void assertSinCupo() {
        assertThrows(ErrorNegocioException.class, () -> consumir());
    }

    @Test
    void testDeberiaNoExigirPlanConElControlApagado() {
        esperar(crearControl(false).consumir(RUC, MATRIZ, UUID.randomUUID()));

        assertTrue(suscripciones.consumos.isEmpty());
    }

    @Test
    void testDeberiaDejarEmitirSinPlanALaEmpresaQueLosFactura() {
        esperar(crearControl(true).consumir(RUC_PLATAFORMA, MATRIZ, UUID.randomUUID()));

        assertTrue(suscripciones.consumos.isEmpty());
    }

    @Test
    void testDeberiaDescontarALaEmpresaQueFacturaCuandoTieneSuscripcionPropia() {
        Suscripcion propia = agregar(1);
        propia.setRuc(RUC_PLATAFORMA);
        ControlDeCupo control = crearControl(true);

        esperar(control.consumir(RUC_PLATAFORMA, MATRIZ, UUID.randomUUID()));

        assertEquals(1, propia.getConsumidos());
        assertThrows(ErrorNegocioException.class, () -> esperar(control.consumir(RUC_PLATAFORMA, MATRIZ, UUID.randomUUID())));
    }

    @Test
    void testDeberiaNoExigirPlanALaEmpresaQueFacturaFueraDeLoQueCubreSuSuscripcionNiAlVencer() {
        Suscripcion deLaSucursal = agregar(1);
        deLaSucursal.setRuc(RUC_PLATAFORMA);
        deLaSucursal.setEstablecimiento(SUCURSAL);
        Suscripcion vencida = agregar(1);
        vencida.setRuc(RUC_PLATAFORMA);
        vencida.setVigenteHasta(HOY.minusDays(1));

        esperar(crearControl(true).consumir(RUC_PLATAFORMA, MATRIZ, UUID.randomUUID()));

        assertTrue(suscripciones.consumos.isEmpty());
    }

    @Test
    void testDeberiaDescontarUnComprobanteYAnotarConQuePlanSeEmitio() {
        Suscripcion suscripcion = agregar(2);
        UUID comprobanteId = UUID.randomUUID();

        consumir(MATRIZ, comprobanteId);

        assertEquals(1, suscripcion.getConsumidos());
        assertEquals(1, suscripcion.calcularDisponibles());
        assertEquals(suscripcion.getId(), suscripciones.consumos.get(comprobanteId));
    }

    @Test
    void testDeberiaDescontarSinTopeEnUnPlanIlimitado() {
        Suscripcion suscripcion = agregar(null);

        consumir();
        consumir();

        assertEquals(2, suscripcion.getConsumidos());
    }

    @Test
    void testDeberiaPasarALaSiguienteSuscripcionCuandoLaPrimeraSeAgota() {
        Suscripcion primera = agregar(1);
        Suscripcion segunda = agregar(1);

        consumir();
        consumir();

        assertEquals(1, primera.getConsumidos());
        assertEquals(1, segunda.getConsumidos());
    }

    @Test
    void testDeberiaGastarPrimeroLaDelEstablecimientoYNoLaDeOtro() {
        Suscripcion general = agregar(5);
        Suscripcion deLaSucursal = agregar(5);
        deLaSucursal.setEstablecimiento(SUCURSAL);

        consumir(SUCURSAL, UUID.randomUUID());
        consumir(MATRIZ, UUID.randomUUID());

        assertEquals(1, deLaSucursal.getConsumidos());
        assertEquals(1, general.getConsumidos());
    }

    @Test
    void testDeberiaRechazarLaEmisionSinNingunPlan() {
        assertSinCupo();
    }

    @Test
    void testDeberiaRechazarLaEmisionConElCupoAgotado() {
        agregar(1);
        consumir();

        assertSinCupo();
    }

    @Test
    void testDeberiaNoGastarUnPlanVencidoAnuladoSinPagarNiDeOtraEmpresa() {
        agregar(5).setVigenteHasta(HOY.minusDays(1));
        agregar(5).setEstado(EstadoSuscripcion.ANULADA);
        agregar(5).setEstado(EstadoSuscripcion.PENDIENTE_PAGO);
        agregar(5).setRuc(OTRO_RUC);

        assertSinCupo();
    }

    @Test
    void testDeberiaGastarElUltimoDiaDeLaVigencia() {
        Suscripcion suscripcion = agregar(1);
        suscripcion.setVigenteHasta(HOY);

        consumir();

        assertEquals(1, suscripcion.getConsumidos());
    }

    @Test
    void testDeberiaAdelantarLaRenovacionCuandoSeAcabaElCupoEnCurso() {
        Suscripcion renovacion = agregar(1);
        renovacion.setVigenteDesde(HOY.plusDays(10));
        renovacion.setVigenteHasta(HOY.plusDays(40));

        consumir();

        assertEquals(HOY, renovacion.getVigenteDesde());
        assertEquals(PeriodicidadPlan.MENSUAL.calcularFin(HOY), renovacion.getVigenteHasta());
        assertEquals(1, renovacion.getConsumidos());
    }

    @Test
    void testDeberiaGastarElPlanEnCursoAntesQueLaRenovacion() {
        Suscripcion renovacion = agregar(5);
        renovacion.setVigenteDesde(HOY.plusDays(21));
        Suscripcion enCurso = agregar(5);

        consumir();

        assertEquals(1, enCurso.getConsumidos());
        assertEquals(0, renovacion.getConsumidos());
        assertEquals(HOY.plusDays(21), renovacion.getVigenteDesde());
    }

    @Test
    void testDeberiaDevolverElCupoUnaSolaVezAunqueElControlEsteApagado() {
        Suscripcion suscripcion = agregar(5);
        UUID comprobanteId = UUID.randomUUID();
        consumir(MATRIZ, comprobanteId);
        consumir();

        devolver(comprobanteId);
        devolver(comprobanteId);

        assertEquals(1, suscripcion.getConsumidos());
    }

    @Test
    void testDeberiaNoDevolverNadaDeUnComprobanteQueNoGastoCupo() {
        Suscripcion suscripcion = agregar(5);
        consumir();

        devolver(UUID.randomUUID());

        assertEquals(1, suscripcion.getConsumidos());
    }
}
