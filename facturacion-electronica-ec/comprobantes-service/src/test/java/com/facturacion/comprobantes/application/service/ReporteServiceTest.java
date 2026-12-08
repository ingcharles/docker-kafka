package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.application.dto.EstadoConteoResponse;
import com.facturacion.comprobantes.application.dto.ResumenResponse;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;
import com.facturacion.comprobantes.infrastructure.rest.ReporteResource;
import com.facturacion.comprobantes.shared.error.CodigoError;

class ReporteServiceTest {

    private static final String RUC = "1722039953001";
    private static final LocalDate DESDE = LocalDate.of(2026, 12, 1);
    private static final LocalDate HASTA = LocalDate.of(2026, 12, 6);

    private static FiltroReporte filtro(String establecimiento, String puntoEmision, TipoComprobante tipo) {
        return ReporteService.armarFiltro(RUC, DESDE, HASTA, establecimiento, puntoEmision, tipo);
    }

    @Test
    void testDeberiaArmarElRangoDeEcuadorConElDiaFinalIncluido() {
        FiltroReporte filtro = filtro(null, null, null);

        assertEquals("2026-12-01T05:00:00Z", filtro.desde().toString());
        assertEquals("2026-12-07T05:00:00Z", filtro.hasta().toString());
    }

    @Test
    void testDeberiaFiltrarSoloPorEmpresaFechasYEstadosAutorizadosSinAlcance() {
        Tuple parametros = Tuple.tuple();

        String sql = ReporteService.armarCondiciones(filtro(null, null, null), List.of("AUTORIZADO", "NOTIFICADO"), parametros);

        assertTrue(sql.contains("c.empresa_ruc = $1"), sql);
        assertTrue(sql.contains("c.fecha_emision >= $2::timestamptz and c.fecha_emision < $3::timestamptz"), sql);
        assertTrue(sql.contains("c.estado in ('AUTORIZADO', 'NOTIFICADO')"), sql);
        assertFalse(sql.contains("establecimiento"), sql);
        assertFalse(sql.contains("tipo_comprobante"), sql);
        assertEquals(3, parametros.size());
    }

    @Test
    void testDeberiaNumerarLosParametrosDelAlcanceEnOrdenYNoConcatenarSusValores() {
        Tuple parametros = Tuple.tuple();

        String sql = ReporteService.armarCondiciones(filtro("001", "002", TipoComprobante.FACTURA), null, parametros);

        assertTrue(sql.contains("c.establecimiento = $4"), sql);
        assertTrue(sql.contains("c.punto_emision = $5"), sql);
        assertTrue(sql.contains("c.tipo_comprobante = 'FACTURA'"), sql);
        assertFalse(sql.contains("001"), sql);
        assertFalse(sql.contains(" c.estado in "), sql);
        assertEquals("001", parametros.getString(3));
        assertEquals("002", parametros.getString(4));
    }

    @Test
    void testDeberiaAgruparLasVentasPorDiaOMesEnHoraDeEcuadorYSoloFacturasPorDefecto() {
        String dia = ReporteService.armarSqlVentas(filtro(null, null, null), AgrupacionReporte.DIA, Tuple.tuple());
        String mes = ReporteService.armarSqlVentas(filtro(null, null, null), AgrupacionReporte.MES, Tuple.tuple());

        assertTrue(dia.contains("date_trunc('day', (c.fecha_emision + interval '-18000 seconds')), 'YYYY-MM-DD'"), dia);
        assertTrue(mes.contains("date_trunc('month', (c.fecha_emision + interval '-18000 seconds')), 'YYYY-MM'"), mes);
        assertTrue(dia.contains("c.tipo_comprobante = 'FACTURA'"), dia);
        assertTrue(dia.endsWith("group by 1 order by 1"), dia);
    }

    @Test
    void testDeberiaRestarLasNotasDeCreditoEnElReporteDeImpuestosYExcluirLasRetenciones() {
        String sql = ReporteService.armarSqlImpuestos(filtro(null, null, null), Tuple.tuple());

        assertTrue(sql.contains("when c.tipo_comprobante = 'NOTA_CREDITO' then -1 else 1 end"), sql);
        assertTrue(sql.contains("c.tipo_comprobante in ('FACTURA', 'NOTA_DEBITO', 'NOTA_CREDITO')"), sql);
        assertTrue(sql.contains("di.codigo_retencion is null"), sql);
    }

    @Test
    void testDeberiaLimitarElReporteDeRetencionesALosComprobantesDeRetencion() {
        String sql = ReporteService.armarSqlRetenciones(filtro(null, null, TipoComprobante.FACTURA), Tuple.tuple());

        assertTrue(sql.contains("c.tipo_comprobante = 'RETENCION'"), sql);
        assertFalse(sql.contains("'FACTURA'"), sql);
        assertTrue(sql.contains("di.codigo_retencion is not null"), sql);
    }

    @Test
    void testDeberiaContarTodosLosEstadosEnElResumenSinFiltrarlos() {
        String sql = ReporteService.armarSqlResumen(filtro(null, null, null), Tuple.tuple());

        assertFalse(sql.contains("c.estado in"), sql);
        assertTrue(sql.contains("group by c.estado"), sql);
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

}
