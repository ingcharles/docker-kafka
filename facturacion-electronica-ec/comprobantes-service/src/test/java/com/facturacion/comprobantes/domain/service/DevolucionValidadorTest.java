package com.facturacion.comprobantes.domain.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;

class DevolucionValidadorTest {

    private static final UUID ITEM = UUID.randomUUID();
    private static final String NUMERO = "001-001-000000001";

    private static DetalleComprobante linea(String cantidad, boolean devuelve) {
        DetalleComprobante detalle = new DetalleComprobante();
        detalle.setItemId(ITEM);
        detalle.setDescripcion("Arroz");
        detalle.setCantidad(new BigDecimal(cantidad));
        detalle.setDevuelveInventario(devuelve);
        return detalle;
    }

    private static Comprobante factura() {
        Comprobante factura = new Comprobante();
        factura.setDetalles(List.of(linea("3", false), linea("2", false)));
        return factura;
    }

    @Test
    void testDeberiaPermitirDevolverHastaLoVendidoEnTodasLasLineas() {
        assertDoesNotThrow(() -> DevolucionValidador.validar(factura(), List.of(linea("4", true)),
            Map.of(ITEM, BigDecimal.ONE), NUMERO));
    }

    @Test
    void testDeberiaRechazarDevolverMasDeLoQueQueda() {
        assertThrows(ErrorNegocioException.class, () -> DevolucionValidador.validar(factura(),
            List.of(linea("5", true)), Map.of(ITEM, BigDecimal.ONE), NUMERO));
    }

    @Test
    void testDeberiaNoContarLasLineasQueNoDevuelven() {
        assertDoesNotThrow(() -> DevolucionValidador.validar(factura(), List.of(linea("50", false)), Map.of(), NUMERO));
    }
}
