package com.facturacion.comprobantes.application.mapper;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.application.dto.ComprobanteResponse;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;

class ComprobanteResponseMapperTest {

    private final ComprobanteResponseMapper mapper = new ComprobanteResponseMapperImpl();

    @Test
    void testDeberiaCalcularElSubtotalDeCadaLineaEnLaRespuesta() {
        Comprobante comprobante = new Comprobante();
        comprobante.setDetalles(List.of(new DetalleComprobante(UUID.randomUUID(), null, "A-1", null, "Arroz",
            new BigDecimal("3"), new BigDecimal("2.50"), new BigDecimal("0.50"), List.of())));

        ComprobanteResponse respuesta = mapper.toResponse(comprobante);

        assertEquals(new BigDecimal("7.00"), respuesta.getDetalles().get(0).getPrecioTotalSinImpuesto());
    }
}
