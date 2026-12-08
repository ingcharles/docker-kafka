package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDate;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.inventario.infrastructure.rest.ReporteInventarioResource;
import com.facturacion.inventario.shared.error.CodigoError;

/** El SQL de los reportes de inventario (sin base de datos) y la validación del rango. */
class ReporteInventarioServiceTest {

    @Test
    void testDeberiaValorarSoloLosProductosActivosDeLaEmpresaConElUltimoCostoPromedio() {
        String sql = ReporteInventarioService.armarSqlValoracion();

        assertTrue(sql.contains("where i.ruc = $1 and i.activo and i.tipo = 'PRODUCTO'"), sql);
        assertTrue(sql.contains("order by k.creado_en desc limit 1"), sql);
        assertTrue(sql.contains("count(*) over () as total_filas"), sql);
        assertTrue(sql.contains("over ())::text as valor_general"), sql);
        assertFalse(sql.contains("limit $"), sql);
    }

    @Test
    void testDeberiaAgruparLosMovimientosPorTipoDentroDelRangoYLaEmpresa() {
        String sql = ReporteInventarioService.armarSqlMovimientos();

        assertTrue(sql.contains("i.ruc = $1 and k.creado_en >= $2::timestamptz and k.creado_en < $3::timestamptz"), sql);
        assertTrue(sql.contains("group by k.tipo_movimiento"), sql);
    }

    @Test
    void testDeberiaContarSoloLasSalidasYOrdenarlasPorCantidad() {
        String sql = ReporteInventarioService.armarSqlSalidas();

        assertTrue(sql.contains("k.tipo_movimiento = 'SALIDA'"), sql);
        assertTrue(sql.contains("order by sum(k.cantidad) desc"), sql);
        assertTrue(sql.contains("total_filas"), sql);
        assertFalse(sql.contains("AJUSTE"), sql);
    }

    @Test
    void testDeberiaAceptarUnRangoDeHastaUnAnoYRechazarElResto() {
        LocalDate desde = LocalDate.of(2026, 1, 1);

        assertDoesNotThrow(() -> ReporteInventarioResource.validarRango(desde, desde.plusDays(365)));
        ErrorNegocioException largo = assertThrows(ErrorNegocioException.class,
            () -> ReporteInventarioResource.validarRango(desde, desde.plusDays(366)));
        assertEquals(CodigoError.REPORTE_RANGO_INVALIDO, largo.getCodigo());
        assertThrows(ErrorNegocioException.class, () -> ReporteInventarioResource.validarRango(desde.plusDays(1), desde));
        assertThrows(ErrorNegocioException.class, () -> ReporteInventarioResource.validarRango(null, desde));
    }
}
