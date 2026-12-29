package com.facturacion.inventario.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.inventario.domain.model.entity.IngresoStock;
import com.facturacion.inventario.domain.model.entity.ReservaStock;
import com.facturacion.inventario.domain.model.enums.EstadoIngresoStock;
import com.facturacion.inventario.domain.model.enums.EstadoReserva;
import com.facturacion.inventario.domain.model.enums.TipoIngresoStock;

class RepartoDevolucionTest {

    private static final UUID ITEM = UUID.randomUUID();
    private static final UUID PRINCIPAL = UUID.randomUUID();
    private static final UUID SECUNDARIA = UUID.randomUUID();

    private static ReservaStock venta(UUID bodega, String cantidad) {
        return new ReservaStock(UUID.randomUUID(), UUID.randomUUID(), ITEM, bodega, new BigDecimal(cantidad),
            EstadoReserva.CONFIRMADO, Instant.now());
    }

    private static IngresoStock devolucion(UUID bodega, String cantidad) {
        return new IngresoStock(UUID.randomUUID(), UUID.randomUUID(), UUID.randomUUID(), ITEM, bodega,
            new BigDecimal(cantidad), BigDecimal.ONE, TipoIngresoStock.DEVOLUCION_VENTA, EstadoIngresoStock.APLICADO,
            Instant.now());
    }

    @Test
    void testDeberiaRepartirEntreLasBodegasDeLasQueSalio() {
        List<RepartoDevolucion.Parte> partes = RepartoDevolucion.repartir(
            List.of(venta(PRINCIPAL, "2"), venta(SECUNDARIA, "3")), List.of(), Map.of(ITEM, new BigDecimal("4")));

        assertEquals(List.of(new RepartoDevolucion.Parte(ITEM, PRINCIPAL, new BigDecimal("2")),
            new RepartoDevolucion.Parte(ITEM, SECUNDARIA, new BigDecimal("2"))), partes);
    }

    @Test
    void testDeberiaNoDevolverMasDeLoVendidoNiRepetirLoYaDevuelto() {
        List<RepartoDevolucion.Parte> partes = RepartoDevolucion.repartir(List.of(venta(PRINCIPAL, "5")),
            List.of(devolucion(PRINCIPAL, "4")), Map.of(ITEM, new BigDecimal("3")));

        assertEquals(List.of(new RepartoDevolucion.Parte(ITEM, PRINCIPAL, BigDecimal.ONE)), partes);
    }
}
