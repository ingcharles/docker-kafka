package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.application.dto.EstadoConteoResponse;
import com.facturacion.comprobantes.application.dto.ImpuestoReporteResponse;
import com.facturacion.comprobantes.application.dto.ResumenResponse;
import com.facturacion.comprobantes.application.dto.VentaPeriodoResponse;
import com.facturacion.comprobantes.application.mapper.ReporteResponseMapperImpl;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.ConteoEstado;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.domain.model.vo.ImpuestoAgrupado;
import com.facturacion.comprobantes.domain.model.vo.VentaPeriodo;
import com.facturacion.comprobantes.infrastructure.rest.ReporteResource;
import com.facturacion.comprobantes.shared.error.CodigoError;

class ReporteServiceTest {

    private static final String RUC = "1722039953001";
    private static final LocalDate DESDE = LocalDate.of(2026, 12, 1);
    private static final LocalDate HASTA = LocalDate.of(2026, 12, 6);

    private static FiltroReporte filtro() {
        return ReporteService.armarFiltro(RUC, DESDE, HASTA, null, null, null);
    }

    private static ReporteService crear(Object respuesta, ReporteRepositorioDoble[] doble) {
        doble[0] = new ReporteRepositorioDoble(respuesta);
        return new ReporteService(doble[0].crear(), new ReporteResponseMapperImpl());
    }

    @Test
    void testDeberiaArmarElRangoDeEcuadorConElDiaFinalIncluido() {
        FiltroReporte filtro = filtro();

        assertEquals("2026-12-01T05:00:00Z", filtro.desde().toString());
        assertEquals("2026-12-07T05:00:00Z", filtro.hasta().toString());
    }

    @Test
    void testDeberiaDevolverLaPaginaDeVentasConElTotalDelRepositorio() {
        ReporteRepositorioDoble[] doble = new ReporteRepositorioDoble[1];
        VentaPeriodo fila = new VentaPeriodo("2026-12-01", 3, new BigDecimal("100.00"), new BigDecimal("5.00"),
            new BigDecimal("112.00"));
        ReporteService servicio = crear(new ResultadoPagina<>(List.of(fila), 7), doble);

        PaginadoResponse<VentaPeriodoResponse> pagina = servicio.reportarVentas(filtro(), AgrupacionReporte.DIA, 1, 1)
            .await().indefinitely();

        assertEquals(List.of("listarVentasPorPeriodo"), doble[0].consultas);
        assertEquals(7, pagina.getTotal());
        assertEquals(1, pagina.getPage());
        assertEquals(1, pagina.getItems().size());
        assertEquals("2026-12-01", pagina.getItems().get(0).periodo());
        assertEquals(new BigDecimal("112.00"), pagina.getItems().get(0).importeTotal());
    }

    @Test
    void testDeberiaDevolverLosImpuestosPorTarifa() {
        ReporteRepositorioDoble[] doble = new ReporteRepositorioDoble[1];
        ImpuestoAgrupado fila = new ImpuestoAgrupado("2", "4", new BigDecimal("15"), new BigDecimal("100.00"),
            new BigDecimal("15.00"), 2);
        ReporteService servicio = crear(new ResultadoPagina<>(List.of(fila), 1), doble);

        PaginadoResponse<ImpuestoReporteResponse> pagina = servicio.reportarImpuestos(filtro(), 0, 20).await().indefinitely();

        assertEquals("4", pagina.getItems().get(0).codigoPorcentaje());
        assertEquals(new BigDecimal("15.00"), pagina.getItems().get(0).valor());
    }

    @Test
    void testDeberiaResumirLosConteosPorEstadoDelRepositorio() {
        ReporteRepositorioDoble[] doble = new ReporteRepositorioDoble[1];
        ReporteService servicio = crear(List.of(new ConteoEstado("AUTORIZADO", 2, new BigDecimal("100.00")),
            new ConteoEstado("NO_AUTORIZADO", 1, new BigDecimal("10.00"))), doble);

        ResumenResponse resumen = servicio.resumir(filtro(), DESDE, HASTA).await().indefinitely();

        assertEquals(List.of("contarPorEstado"), doble[0].consultas);
        assertEquals(3, resumen.total());
        assertEquals(2, resumen.autorizados());
        assertEquals(1, resumen.rechazados());
    }

    @Test
    void testDeberiaClasificarLosEstadosDelResumen() {
        ResumenResponse resumen = ReporteService.armarResumen(DESDE, HASTA, List.of(
            new EstadoConteoResponse("AUTORIZADO", 2, new BigDecimal("100.00")),
            new EstadoConteoResponse("NOTIFICADO", 3, new BigDecimal("50.50")),
            new EstadoConteoResponse("NO_AUTORIZADO", 1, new BigDecimal("10.00")),
            new EstadoConteoResponse("STOCK_INSUFICIENTE", 1, BigDecimal.ZERO),
            new EstadoConteoResponse("FIRMADO", 4, new BigDecimal("7.00")),
            new EstadoConteoResponse("ANULADO", 1, new BigDecimal("9.00"))));

        assertEquals(12, resumen.total());
        assertEquals(5, resumen.autorizados());
        assertEquals(2, resumen.rechazados());
        assertEquals(4, resumen.pendientes());
        assertEquals(1, resumen.anulados());
        assertEquals(new BigDecimal("150.50"), resumen.importeAutorizado());
    }

    @Test
    void testDeberiaRechazarUnRangoSinFechasInvertidoOMayorAUnAnio() {
        assertThrows(ErrorNegocioException.class, () -> ReporteResource.validarRango(null, HASTA));
        assertThrows(ErrorNegocioException.class, () -> ReporteResource.validarRango(DESDE, null));
        ErrorNegocioException invertido = assertThrows(ErrorNegocioException.class,
            () -> ReporteResource.validarRango(HASTA, DESDE));
        assertEquals(CodigoError.REPORTE_RANGO_INVALIDO, invertido.getCodigo());
        assertThrows(ErrorNegocioException.class,
            () -> ReporteResource.validarRango(DESDE, DESDE.plusDays(366)));
        ReporteResource.validarRango(DESDE, DESDE.plusDays(365));
        ReporteResource.validarRango(DESDE, DESDE);
    }

    @Test
    void testDeberiaConservarElTipoPedidoEnElFiltro() {
        assertEquals(TipoComprobante.NOTA_CREDITO,
            ReporteService.armarFiltro(RUC, DESDE, HASTA, "001", "002", TipoComprobante.NOTA_CREDITO).tipo());
    }
}
