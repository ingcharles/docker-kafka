package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;

/**
 * El SQL del upsert se genera a partir de la definición del catálogo; estos tests fijan su forma. Un bug real que
 * ya ocurrió: declarar el parámetro como {@code $n::numeric} hace que el cliente de Postgres exija un tipo numérico y
 * rechace el String con el que viajan los DECIMAL y las fechas — y ningún test unitario miraba el SQL.
 */
class CatalogoAdminServiceSqlTest {

    private static String sql(Catalogo catalogo) {
        return CatalogoAdminService.armarInsertSql(CatalogoDef.buscar(catalogo.nombre()).orElseThrow());
    }

    @Test
    void testDeberiaDeclararDecimalesYFechasComoTextoAntesDeConvertirlos() {
        String sql = sql(Catalogo.TARIFA_IMPUESTO);
        assertTrue(sql.contains("$4::text::numeric"), sql); // tarifa
        assertTrue(sql.contains("$6::text::date"), sql);    // vigente_desde
        assertTrue(sql.contains("$7::text::date"), sql);    // vigente_hasta
    }

    @Test
    void testDeberiaNoDeclararNingunParametroDirectamenteComoNumericoNiFecha() {
        for (Catalogo catalogo : Catalogo.values()) {
            String sql = sql(catalogo);
            assertFalse(sql.matches("(?s).*\\$\\d+::(numeric|date).*"), catalogo + ": " + sql);
        }
    }

    @Test
    void testDeberiaInsertarSinClausulaDeConflictoParaQueUnaClaveRepetidaFalle() {
        String sql = sql(Catalogo.RETENCION);
        assertTrue(sql.startsWith("insert into retencion ("), sql);
        assertFalse(sql.contains("on conflict"), sql);
        assertTrue(sql.endsWith("activo"), sql);
        assertEquals(1, sql.split("returning", -1).length - 1);
    }

    @Test
    void testDeberiaActualizarSoloLasColumnasNoClaveYBuscarPorLaClaveCompleta() {
        String sql = CatalogoAdminService.armarUpdateSql(CatalogoDef.buscar(Catalogo.RETENCION.nombre()).orElseThrow());
        String asignaciones = sql.substring(sql.indexOf(" set "), sql.indexOf(" where "));
        assertFalse(asignaciones.contains("impuesto_codigo ="), asignaciones);
        assertFalse(asignaciones.contains("vigente_desde ="), asignaciones);
        assertTrue(asignaciones.contains("actualizado_en = now()"), asignaciones);
        assertTrue(sql.contains(" where impuesto_codigo = $"), sql);
        assertTrue(sql.contains("and vigente_desde = $"), sql);
        assertTrue(sql.contains("::text::date"), sql);
    }

    @Test
    void testDeberiaCambiarSoloElEstadoYNumerarLasClavesDesdeElSegundoParametro() {
        String sql = CatalogoAdminService.armarEstadoSql(CatalogoDef.buscar(Catalogo.FORMA_PAGO.nombre()).orElseThrow());
        assertEquals("update forma_pago set activo = $1, actualizado_en = now() where codigo = $2 returning "
            + "codigo, descripcion, vigente_desde::text as vigente_desde, vigente_hasta::text as vigente_hasta, activo", sql);
    }
}
