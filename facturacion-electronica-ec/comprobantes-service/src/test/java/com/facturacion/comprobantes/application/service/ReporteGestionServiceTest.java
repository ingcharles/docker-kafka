package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.application.dto.ComprobanteObservadoResponse;
import com.facturacion.comprobantes.application.dto.VentaClienteResponse;
import com.facturacion.comprobantes.application.dto.VentaNetaResponse;
import com.facturacion.comprobantes.application.mapper.ReporteResponseMapperImpl;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.vo.ComprobanteObservado;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.domain.model.vo.VentaCliente;
import com.facturacion.comprobantes.domain.model.vo.VentaNetaPeriodo;

class ReporteGestionServiceTest {

    private static final FiltroReporte FILTRO = new FiltroReporte("1722039953001", Instant.parse("2026-12-01T05:00:00Z"),
        Instant.parse("2026-12-07T05:00:00Z"), null, null, null);

    private static ReporteGestionService crear(ReporteRepositorioDoble doble) {
        return new ReporteGestionService(doble.crear(), new ReporteResponseMapperImpl());
    }

    @Test
    void testDeberiaDevolverLosClientesConElTotalDelRepositorio() {
        ReporteRepositorioDoble doble = new ReporteRepositorioDoble(new ResultadoPagina<>(
            List.of(new VentaCliente("1710034065", "Cliente Uno", 4, new BigDecimal("200.00"), new BigDecimal("230.00"))), 12));

        PaginadoResponse<VentaClienteResponse> pagina = crear(doble).reportarVentasPorCliente(FILTRO, 0, 1).await().indefinitely();

        assertEquals(List.of("listarVentasPorCliente"), doble.consultas);
        assertEquals(12, pagina.getTotal());
        assertEquals("Cliente Uno", pagina.getItems().get(0).razonSocial());
        assertEquals(new BigDecimal("230.00"), pagina.getItems().get(0).importeTotal());
    }

    @Test
    void testDeberiaCalcularLaVentaNetaConLosCreditosRestando() {
        ReporteRepositorioDoble doble = new ReporteRepositorioDoble(new ResultadoPagina<>(
            List.of(new VentaNetaPeriodo("2026-12", new BigDecimal("1000.00"), new BigDecimal("50.00"), new BigDecimal("120.50"))), 1));

        PaginadoResponse<VentaNetaResponse> pagina = crear(doble).reportarVentasNetas(FILTRO, AgrupacionReporte.MES, 0, 20)
            .await().indefinitely();

        assertEquals(new BigDecimal("929.50"), pagina.getItems().get(0).ventaNeta());
        assertEquals(new BigDecimal("120.50"), pagina.getItems().get(0).notasCredito());
    }

    @Test
    void testDeberiaListarLosObservadosConSuMotivo() {
        UUID id = UUID.randomUUID();
        ReporteRepositorioDoble doble = new ReporteRepositorioDoble(new ResultadoPagina<>(List.of(new ComprobanteObservado(id,
            "FACTURA", "001-001-000000010", Instant.parse("2026-12-02T15:00:00Z"), "NO_AUTORIZADO", "Clave repetida",
            "Cliente Uno", new BigDecimal("11.50"))), 1));

        PaginadoResponse<ComprobanteObservadoResponse> pagina = crear(doble).reportarObservados(FILTRO, 0, 20).await().indefinitely();

        assertEquals(List.of("listarObservados"), doble.consultas);
        assertEquals(id, pagina.getItems().get(0).id());
        assertEquals("Clave repetida", pagina.getItems().get(0).motivoRechazo());
    }
}
