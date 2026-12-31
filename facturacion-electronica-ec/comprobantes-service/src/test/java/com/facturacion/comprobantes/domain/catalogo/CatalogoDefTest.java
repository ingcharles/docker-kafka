package com.facturacion.comprobantes.domain.catalogo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.domain.model.enums.CategoriaPlan;
import com.facturacion.comprobantes.shared.error.CodigoError;

class CatalogoDefTest {

    private static CatalogoDef obtenerDefinicion(Catalogo catalogo) {
        return CatalogoDef.buscar(catalogo.nombre()).orElseThrow();
    }

    private static Map<String, Object> mapa(Object... paresClaveValor) {
        Map<String, Object> valores = new HashMap<>();
        for (int indice = 0; indice < paresClaveValor.length; indice += 2) {
            valores.put((String) paresClaveValor[indice], paresClaveValor[indice + 1]);
        }
        return valores;
    }

    /** Debe lanzar un ErrorNegocioException con ese código; devuelve la excepción para revisar detalles. */
    private static ErrorNegocioException rechaza(Executable accion, CodigoError esperado) {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class, accion);
        assertEquals(esperado, error.getCodigo());
        return error;
    }

    /** Rechazo por campos inválidos: el código del error es CAMPOS_INVALIDOS y el detalle trae el texto del campo. */
    private static void rechazaCampo(Executable accion, String fragmentoDelDetalle) {
        ErrorNegocioException error = rechaza(accion, CodigoError.CAMPOS_INVALIDOS);
        assertTrue(error.getDetalles().stream().anyMatch(detalle -> detalle.contains(fragmentoDelDetalle)),
            "Los detalles " + error.getDetalles() + " deberían mencionar '" + fragmentoDelDetalle + "'");
    }

    @Test
    void testDeberiaExigirDefinicionConClaveParaTodosLosCatalogosDelEnum() {
        assertEquals(Catalogo.values().length, CatalogoDef.TODOS.size());
        assertEquals(CatalogoDef.TODOS.size(),
            new HashSet<>(CatalogoDef.TODOS.stream().map(CatalogoDef::nombre).toList()).size(), "nombres únicos");
        CatalogoDef.TODOS.forEach(definicion -> assertFalse(definicion.listarClaves().isEmpty(), definicion.nombre() + " sin clave"));
    }

    @Test
    void testDeberiaAceptarSoloLasCategoriasDePlanDelEnum() {
        CatalogoDef plan = obtenerDefinicion(Catalogo.PLAN);

        for (String categoria : CategoriaPlan.listarNombres()) {
            assertEquals(categoria, plan.validar(mapa("codigo", "PRUEBA", "descripcion", "Prueba", "categoria", categoria, "periodicidad", "ANUAL",
                "precio", "10", "iva_codigo_porcentaje", "4")).get("categoria"));
        }
        rechazaCampo(() -> plan.validar(mapa("codigo", "PRUEBA", "descripcion", "Prueba", "categoria", "Gobierno", "periodicidad", "ANUAL",
            "precio", "10", "iva_codigo_porcentaje", "4")), "Emprendedor, Pyme, Corporativo");
    }

    @Test
    void testDeberiaBuscarUnCatalogoPorSuNombreDeCable() {
        assertEquals(Catalogo.FORMA_PAGO, CatalogoDef.buscar("forma_pago").orElseThrow().catalogo());
        assertTrue(CatalogoDef.buscar("no_existe").isEmpty());
    }

    @Test
    void testDeberiaValidarElTipoDeComprobanteConSuClaveYActivarloPorDefecto() {
        Map<String, Object> valoresValidados = obtenerDefinicion(Catalogo.TIPO_COMPROBANTE).validar(mapa("codigo", "08", "clave", "BOLETO", "descripcion", "Boleto"));
        assertEquals("BOLETO", valoresValidados.get("clave"));
        assertEquals(true, valoresValidados.get(CatalogoDef.COL_ACTIVO));
        rechazaCampo(() -> obtenerDefinicion(Catalogo.TIPO_COMPROBANTE).validar(mapa("codigo", "08", "descripcion", "Boleto")), "'clave' es obligatorio");
    }

    @Test
    void testDeberiaAplicarValoresPorDefectoDeVigenciaYActivoALaFormaDePago() {
        Map<String, Object> valoresValidados = obtenerDefinicion(Catalogo.FORMA_PAGO).validar(mapa("codigo", "22", "descripcion", "NUEVA"));
        assertEquals("22", valoresValidados.get("codigo"));
        assertEquals("1900-01-01", valoresValidados.get(CatalogoDef.COL_VIGENTE_DESDE));
        assertEquals(Boolean.TRUE, valoresValidados.get(CatalogoDef.COL_ACTIVO));
        assertNull(valoresValidados.get(CatalogoDef.COL_VIGENTE_HASTA));
    }

    @Test
    void testDeberiaNormalizarDecimalesYFechasDeLaRetencion() {
        Map<String, Object> valoresValidados = obtenerDefinicion(Catalogo.RETENCION).validar(mapa(
            "impuesto_codigo", "6", "codigo", "4586", "vigente_desde", "2025-05-01",
            "descripcion", "ISD 2.5%", "porcentaje", 2.50));
        assertEquals("2.5", valoresValidados.get(CatalogoDef.COL_PORCENTAJE));
        assertEquals("2025-05-01", valoresValidados.get(CatalogoDef.COL_VIGENTE_DESDE));
    }

    @Test
    void testDeberiaRechazarUnCuerpoNuloYCamposDesconocidos() {
        rechaza(() -> obtenerDefinicion(Catalogo.IMPUESTO).validar(null), CodigoError.CUERPO_OBLIGATORIO);
        rechaza(() -> obtenerDefinicion(Catalogo.IMPUESTO).validar(mapa("codigo", "9", "descripcion", "X", "otro", "1")),
            CodigoError.CAMPO_DESCONOCIDO);
    }

    @Test
    void testDeberiaRechazarCamposFaltantesYLongitudesExcedidas() {
        rechazaCampo(() -> obtenerDefinicion(Catalogo.IMPUESTO).validar(mapa("descripcion", "X")), "'codigo' es obligatorio");
        rechazaCampo(() -> obtenerDefinicion(Catalogo.IMPUESTO).validar(mapa("codigo", "123", "descripcion", "X")),
            "entre 1 y 2");
    }

    @Test
    void testDeberiaAgruparVariosProblemasEnUnSoloErrorConDetalles() {
        ErrorNegocioException error = rechaza(() -> obtenerDefinicion(Catalogo.TARIFA_IMPUESTO).validar(mapa(
            "tarifa", "abc", "vigente_desde", "01/02/2025")), CodigoError.CAMPOS_INVALIDOS);
        // faltan impuesto_codigo, codigo_porcentaje, descripcion; tarifa no numérica; fecha mal escrita
        assertTrue(error.getDetalles().size() >= 5, "detalles: " + error.getDetalles());
    }

    @Test
    void testDeberiaRechazarTiposYRangosInvalidos() {
        rechazaCampo(() -> obtenerDefinicion(Catalogo.TARIFA_IMPUESTO).validar(mapa(
            "impuesto_codigo", "2", "codigo_porcentaje", "9", "descripcion", "X", "tarifa", "abc")),
            "'tarifa' debe ser numérico");
        rechazaCampo(() -> obtenerDefinicion(Catalogo.RETENCION).validar(mapa(
            "impuesto_codigo", "2", "codigo", "99", "descripcion", "X", "porcentaje", 101)), "entre 0 y 100");
        rechazaCampo(() -> obtenerDefinicion(Catalogo.FORMA_PAGO).validar(mapa(
            "codigo", "22", "descripcion", "X", "vigente_desde", "01/02/2025")), "yyyy-MM-dd");
        rechazaCampo(() -> obtenerDefinicion(Catalogo.IMPUESTO).validar(mapa("codigo", "9", "descripcion", "X", "activo", "tal")),
            "true o false");
    }

    @Test
    void testDeberiaRechazarUnaVigenciaInvertida() {
        rechazaCampo(() -> obtenerDefinicion(Catalogo.FORMA_PAGO).validar(mapa(
            "codigo", "22", "descripcion", "X", "vigente_desde", "2025-05-01", "vigente_hasta", "2025-04-30")),
            "anterior");
    }

    @Test
    void testDeberiaDeclararVigenciaSoloEnLosCatalogosQueLaTienen() {
        assertEquals(List.of(Catalogo.TARIFA_IMPUESTO, Catalogo.FORMA_PAGO, Catalogo.RETENCION),
            CatalogoDef.TODOS.stream().filter(CatalogoDef::tieneVigencia).map(CatalogoDef::catalogo).toList());
    }

    @Test
    void testDeberiaVersionarLaTarifaPorFechaYTipoAsumiendoPorcentajeSinTipo() {
        CatalogoDef definicion = obtenerDefinicion(Catalogo.TARIFA_IMPUESTO);

        Map<String, Object> valores = definicion.validar(mapa(
            "impuesto_codigo", "3", "codigo_porcentaje", "3011", "descripcion", "ICE cigarrillos", "tarifa", "0.16"));

        assertEquals("PORCENTAJE", valores.get("tipo_tarifa"));
        assertEquals(List.of("impuesto_codigo", "codigo_porcentaje", "tipo_tarifa", "vigente_desde"),
            definicion.listarClaves().stream().map(CatalogoDef.Columna::nombre).toList());
    }

    @Test
    void testDeberiaAdmitirEnElTipoDeTarifaSoloLosValoresDelEnum() {
        CatalogoDef definicion = obtenerDefinicion(Catalogo.TARIFA_IMPUESTO);

        assertEquals("ESPECIFICA", definicion.validar(mapa("impuesto_codigo", "3", "codigo_porcentaje", "3011",
            "descripcion", "X", "tarifa", "0.16", "tipo_tarifa", "ESPECIFICA")).get("tipo_tarifa"));
        rechazaCampo(() -> definicion.validar(mapa("impuesto_codigo", "3", "codigo_porcentaje", "3011",
            "descripcion", "X", "tarifa", "0.16", "tipo_tarifa", "OTRA")), "debe ser uno de");
    }

    @Test
    void testDeberiaValidarElEstadoConLaClaveYActivoYRechazarOtrosCampos() {
        CatalogoDef definicion = obtenerDefinicion(Catalogo.FORMA_PAGO);
        Map<String, Object> valores = definicion.validarEstado(mapa("codigo", " 01 ", "activo", "false"));
        assertEquals("01", valores.get("codigo"));
        assertEquals(Boolean.FALSE, valores.get("activo"));
        assertEquals(2, valores.size());
        rechaza(() -> definicion.validarEstado(mapa("codigo", "01", "activo", true, "descripcion", "X")),
            CodigoError.CAMPO_DESCONOCIDO);
        rechazaCampo(() -> definicion.validarEstado(mapa("codigo", "01")), "activo");
        rechazaCampo(() -> definicion.validarEstado(mapa("activo", true)), "codigo");
    }

    @Test
    void testDeberiaUsarLosValoresPorDefectoDeLaClaveAlCambiarElEstado() {
        CatalogoDef definicion = obtenerDefinicion(Catalogo.TARIFA_IMPUESTO);
        Map<String, Object> valores = definicion.validarEstado(
            mapa("impuesto_codigo", "2", "codigo_porcentaje", "4", "activo", true));
        assertEquals("PORCENTAJE", valores.get("tipo_tarifa"));
        assertEquals("1900-01-01", valores.get("vigente_desde"));
    }
}
