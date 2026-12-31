package com.facturacion.comprobantes.domain.model;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;
import com.facturacion.comprobantes.domain.model.vo.Plan;

class SuscripcionTest {

    @Test
    void testDeberiaCalcularLaVigenciaMensualYAnualSinPasarseUnDia() {
        LocalDate desde = LocalDate.of(2027, 1, 15);

        assertEquals(LocalDate.of(2027, 2, 14), PeriodicidadPlan.MENSUAL.calcularFin(desde));
        assertEquals(LocalDate.of(2028, 1, 14), PeriodicidadPlan.ANUAL.calcularFin(desde));
    }

    @Test
    void testDeberiaSumarElIvaRedondeandoADosDecimales() {
        Plan plan = new Plan("BASICO", "Plan básico", "Emprendedor", PeriodicidadPlan.MENSUAL, 100, new BigDecimal("9.99"), "4", true);

        assertEquals(new BigDecimal("11.49"), plan.calcularTotal(new BigDecimal("15")));
    }

    @Test
    void testDeberiaActivarseYLlevarElSaldoYElCupo() {
        Suscripcion suscripcion = new Suscripcion();
        suscripcion.setPeriodicidad(PeriodicidadPlan.MENSUAL);
        suscripcion.setTotal(new BigDecimal("11.49"));
        suscripcion.registrarPago(new BigDecimal("10.00"), Instant.now());

        assertEquals(new BigDecimal("1.49"), suscripcion.calcularSaldo());
        assertNull(suscripcion.calcularDisponibles());
        suscripcion.activar(LocalDate.of(2027, 3, 1), Instant.now());

        assertEquals(EstadoSuscripcion.ACTIVA, suscripcion.getEstado());
        assertEquals(LocalDate.of(2027, 3, 31), suscripcion.getVigenteHasta());
    }
}
