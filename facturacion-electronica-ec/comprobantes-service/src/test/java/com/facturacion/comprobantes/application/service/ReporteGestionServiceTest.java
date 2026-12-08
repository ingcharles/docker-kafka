package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.comprobantes.application.dto.VentaNetaResponse;
import com.facturacion.comprobantes.domain.model.enums.AgrupacionReporte;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.FiltroReporte;

/** El SQL de los reportes de gestión (sin base de datos) y la venta neta. */
class ReporteGestionServiceTest {

    private static final String RUC = "1722039953001";

    private static FiltroReporte filtro(TipoComprobante tipo) {
        return ReporteService.armarFiltro(RUC, LocalDate.of(2026, 12, 1), LocalDate.of(2026, 12, 31), null, null, tipo);
    }

    @Test
    void testDeberiaOrdenarLosClientesPorImporteYPedirElTotalEnLaMismaConsulta() {
        Tuple parametros = Tuple.tuple();

        String sql = ReporteGestionService.armarSqlVentasPorCliente(filtro(TipoComprobante.FACTURA), parametros);

        assertTrue(sql.contains("group by c.comprador_identificacion order by sum(c.importe_total) desc"), sql);
        assertTrue(sql.contains("c.estado in ('AUTORIZADO', 'NOTIFICADO')"), sql);
        assertTrue(sql.contains("count(*) over () as total_filas"), sql);
        assertFalse(sql.contains("limit"), sql);
        assertEquals(3, parametros.size());
    }

    @Test
    void testDeberiaAgruparLosProductosPorCodigoPrincipalDeLaLinea() {
        Tuple parametros = Tuple.tuple();

        String sql = ReporteGestionService.armarSqlVentasPorItem(filtro(TipoComprobante.FACTURA), parametros);

        assertTrue(sql.contains("from detalle_comprobante d join comprobante c on c.id = d.comprobante_id"), sql);
        assertTrue(sql.contains("group by d.codigo_principal order by sum(d.precio_total_sin_impuesto) desc"), sql);
        assertTrue(sql.contains("total_filas"), sql);
    }

    @Test
    void testDeberiaUnirLasFormasDePagoConSuDescripcionDelCatalogo() {
        String sql = ReporteGestionService.armarSqlVentasPorFormaPago(filtro(TipoComprobante.FACTURA), Tuple.tuple());

        assertTrue(sql.contains("join comprobante c on c.id = p.comprobante_id left join forma_pago fp on fp.codigo = p.forma_pago"), sql);
        assertTrue(sql.contains("group by p.forma_pago"), sql);
    }

    @Test
    void testDeberiaAgruparLasVentasPorEstablecimientoYPuntoDeEmision() {
        String sql = ReporteGestionService.armarSqlVentasPorEstablecimiento(filtro(null), Tuple.tuple());

        assertTrue(sql.contains("group by c.establecimiento, c.punto_emision order by c.establecimiento, c.punto_emision"), sql);
    }

    @Test
    void testDeberiaSumarFacturasYDebitosYRestarCreditosSoloDeEsosTipos() {
        Tuple parametros = Tuple.tuple();

        String sql = ReporteGestionService.armarSqlVentasNetas(filtro(null), AgrupacionReporte.MES, parametros);

        assertTrue(sql.contains("date_trunc('month'"), sql);
        assertTrue(sql.contains("case when c.tipo_comprobante = 'FACTURA' then c.importe_total end"), sql);
        assertTrue(sql.contains("case when c.tipo_comprobante = 'NOTA_CREDITO' then c.importe_total end"), sql);
        assertTrue(sql.contains("and c.tipo_comprobante in ('FACTURA', 'NOTA_DEBITO', 'NOTA_CREDITO')"), sql);
        assertEquals(3, parametros.size());
    }

    @Test
    void testDeberiaCalcularLaVentaNetaConLosCreditosRestando() {
        VentaNetaResponse neta = ReporteGestionService.armarVentaNeta("2026-12", new BigDecimal("1000.00"),
            new BigDecimal("50.00"), new BigDecimal("120.50"));

        assertEquals(new BigDecimal("929.50"), neta.ventaNeta());
    }

    @Test
    void testDeberiaListarSoloLosRechazadosYAcotarLaCantidad() {
        Tuple parametros = Tuple.tuple();

        String sql = ReporteGestionService.armarSqlObservados(filtro(null), parametros);

        assertTrue(sql.contains("c.estado in ('NO_AUTORIZADO', 'FIRMA_FALLIDA', 'STOCK_INSUFICIENTE')"), sql);
        assertTrue(sql.endsWith("order by c.fecha_emision desc, c.id"), sql);
        assertFalse(sql.contains("'AUTORIZADO'"), sql);
    }
}
