package com.facturacion.comprobantes.domain.service;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.domain.model.enums.ImpuestoSri;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoIdentificacionSri;
import com.facturacion.comprobantes.domain.model.enums.TipoTarifa;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha.FormaPagoRow;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha.ImpuestoRow;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha.RetencionRow;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha.SustentoRow;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha.TarifaRow;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha.TipoIdentificacionRow;
import com.facturacion.comprobantes.shared.error.CodigoError;

class CatalogosValidadorTest {

    private static final LocalDate SIN_INICIO = LocalDate.of(1900, 1, 1);
    private static final LocalDate HOY = LocalDate.of(2026, 11, 5);
    private static final String IVA = ImpuestoSri.IVA.codigo();
    private static final String ICE = ImpuestoSri.ICE.codigo();
    /** Impuestos a retener (Tabla 19). */
    private static final String RENTA = "1";
    private static final String RETENCION_IVA = "2";
    private static final String ISD = "6";
    private static final String RUC = TipoIdentificacionSri.RUC.codigo();
    private static final String CONSUMIDOR_FINAL = TipoIdentificacionSri.CONSUMIDOR_FINAL.codigo();

    private static BigDecimal d(String valor) {
        return new BigDecimal(valor);
    }

    private static CatalogosSriAFecha catalogos(LocalDate fecha, List<TarifaRow> tarifas,
            List<RetencionRow> retenciones, List<SustentoRow> sustentos) {
        return new CatalogosSriAFecha(fecha,
            List.of(new FormaPagoRow("01", "SIN UTILIZACION DEL SISTEMA FINANCIERO", SIN_INICIO, null, true),
                new FormaPagoRow("19", "TARJETA DE CREDITO", SIN_INICIO, LocalDate.of(2020, 1, 1), true)),
            List.of(new ImpuestoRow(IVA, "IVA", true), new ImpuestoRow(ICE, "ICE", true),
                new ImpuestoRow("5", "IRBPNR", true)),
            tarifas,
            List.of(new TipoIdentificacionRow(RUC, "RUC", false, true),
                new TipoIdentificacionRow(CONSUMIDOR_FINAL, "VENTA A CONSUMIDOR FINAL", true, true)),
            List.of(new ImpuestoRow(RENTA, "RENTA", true), new ImpuestoRow(RETENCION_IVA, "IVA", true),
                new ImpuestoRow(ISD, "ISD", true)),
            retenciones, sustentos);
    }

    private static final List<TarifaRow> TARIFAS_IVA = List.of(
        new TarifaRow(IVA, "4", "IVA 15%", d("15.00"), SIN_INICIO, null, true),
        new TarifaRow(IVA, "3", "IVA 14%", d("14.00"), SIN_INICIO, LocalDate.of(2017, 5, 31), true),
        new TarifaRow(IVA, "8", "IVA diferenciado", d("8.00"), SIN_INICIO, null, false));

    private static final List<RetencionRow> RETENCIONES = List.of(
        new RetencionRow(RETENCION_IVA, "9", SIN_INICIO, "Retención IVA 10%", d("10.00"), null, null, true),
        new RetencionRow(ISD, "4580", SIN_INICIO, "ISD 5%", d("5.00"), null, LocalDate.of(2021, 12, 31), true),
        new RetencionRow(ISD, "4580", LocalDate.of(2024, 4, 1), "ISD 5%", d("5.00"), null, null, true));

    private final CatalogosSriAFecha completo = catalogos(HOY, TARIFAS_IVA, RETENCIONES, List.of());

    /** Debe lanzar un ErrorNegocioException con ese código. */
    private static void rechaza(Executable accion, CodigoError esperado) {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class, accion);
        assertEquals(esperado, error.getCodigo());
    }

    private static void assertTarifa(String esperada, BigDecimal real) {
        assertEquals(0, d(esperada).compareTo(real), "tarifa esperada " + esperada + " pero fue " + real);
    }

    // ---- formas de pago ----

    @Test
    void testDeberiaExcluirLasFormasDePagoCuyaVigenciaYaTermino() {
        assertEquals(Set.of("01"), completo.obtenerFormasPagoVigentes());
        assertEquals("TARJETA DE CREDITO", completo.obtenerDescripcionFormaPago("19"));
        assertEquals("FORMA DE PAGO 05", completo.obtenerDescripcionFormaPago("05"));
    }

    // ---- tarifas ----

    @Test
    void testDeberiaTomarLaTarifaDelCatalogoSiElClienteNoLaManda() {
        assertTarifa("15", CatalogosValidador.resolverTarifa(completo, IVA, "4", null));
    }

    @Test
    void testDeberiaExigirQueLaTarifaDelClienteCoincidaConElCatalogo() {
        assertTarifa("15", CatalogosValidador.resolverTarifa(completo, IVA, "4", d("15")));
        rechaza(() -> CatalogosValidador.resolverTarifa(completo, IVA, "4", d("12")), CodigoError.TARIFA_NO_COINCIDE);
    }

    @Test
    void testDeberiaRechazarUnCodigoPorcentajeInexistenteVencidoOInactivo() {
        for (String codigoPorcentaje : List.of("99", "3", "8")) { // inexistente, vencido (2017), inactivo
            rechaza(() -> CatalogosValidador.resolverTarifa(completo, IVA, codigoPorcentaje, null),
                CodigoError.PORCENTAJE_IMPUESTO_NO_VIGENTE);
        }
    }

    @Test
    void testDeberiaEvaluarLaVigenciaALaFechaDeEmision() {
        CatalogosSriAFecha en2016 = catalogos(LocalDate.of(2016, 12, 1), TARIFAS_IVA, RETENCIONES, List.of());
        assertTarifa("14", CatalogosValidador.resolverTarifa(en2016, IVA, "3", null));
    }

    @Test
    void testDeberiaRechazarUnImpuestoInexistente() {
        rechaza(() -> CatalogosValidador.resolverTarifa(completo, "9", "1", d("1")), CodigoError.IMPUESTO_NO_EXISTE);
    }

    @Test
    void testDeberiaUsarLaTarifaDelRequestParaImpuestosSinTarifasEnElCatalogo() {
        // ICE: el catálogo no trae sus tarifas; la tarifa viaja con el request / el ítem
        assertTarifa("75", CatalogosValidador.resolverTarifa(completo, ICE, "3011", d("75")));
        rechaza(() -> CatalogosValidador.resolverTarifa(completo, ICE, "3011", null),
            CodigoError.TARIFA_NO_DISPONIBLE);
    }

    @Test
    void testDeberiaFallarConCodigoPropioSiLaReplicaEstaVaciaYElClienteNoMandaLaTarifaDelIva() {
        CatalogosSriAFecha vacio = new CatalogosSriAFecha(HOY, List.of(), List.of(), List.of(), List.of(), List.of(),
            List.of(), List.of());
        rechaza(() -> CatalogosValidador.resolverTarifa(vacio, IVA, "4", null), CodigoError.TARIFA_NO_DISPONIBLE);
        // y si el cliente manda la tarifa, se acepta sin validar (no hay catálogo contra el que validar)
        assertTarifa("15", CatalogosValidador.resolverTarifa(vacio, IVA, "4", d("15")));
    }

    // ---- tipo de identificación ----

    @Test
    void testDeberiaAdmitirConsumidorFinalSoloEnFactura() {
        assertDoesNotThrow(() -> CatalogosValidador.validarTipoIdentificacion(completo, CONSUMIDOR_FINAL,
            TipoComprobante.FACTURA, "x"));
        for (TipoComprobante tipo : List.of(TipoComprobante.NOTA_CREDITO, TipoComprobante.NOTA_DEBITO,
            TipoComprobante.RETENCION, TipoComprobante.LIQUIDACION_COMPRA)) {
            rechaza(() -> CatalogosValidador.validarTipoIdentificacion(completo, CONSUMIDOR_FINAL, tipo, "x"),
                CodigoError.CONSUMIDOR_FINAL_SOLO_FACTURA);
        }
        assertDoesNotThrow(() -> CatalogosValidador.validarTipoIdentificacion(completo, RUC,
            TipoComprobante.NOTA_CREDITO, "x"));
    }

    @Test
    void testDeberiaRechazarUnTipoDeIdentificacionFueraDeLaTabla6() {
        rechaza(() -> CatalogosValidador.validarTipoIdentificacion(completo, "09", TipoComprobante.FACTURA, "x"),
            CodigoError.TIPO_IDENTIFICACION_NO_EXISTE);
    }

    // ---- retenciones ----

    @Test
    void testDeberiaValidarElCodigoYElPorcentajeDeLaRetencionDeIva() {
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(completo, RETENCION_IVA, "9", d("10")));
        rechaza(() -> CatalogosValidador.validarRetencion(completo, RETENCION_IVA, "9", d("20")),
            CodigoError.PORCENTAJE_RETENER_NO_COINCIDE);
        rechaza(() -> CatalogosValidador.validarRetencion(completo, RETENCION_IVA, "55", d("10")),
            CodigoError.CODIGO_RETENCION_NO_EXISTE);
    }

    @Test
    void testDeberiaValidarElCodigoYElPorcentajeDeLaRetencionDeRentaCuandoHayCodigosCargados() {
        CatalogosSriAFecha conRenta = catalogos(HOY, TARIFAS_IVA, List.of(
            new RetencionRow(RENTA, "303", SIN_INICIO, "Honorarios profesionales", d("10.00"), null, null, true),
            new RetencionRow(RENTA, "338", SIN_INICIO, "Banano", d("1.00"), d("2.00"), null, true)), List.of());
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "303", d("10")));
        rechaza(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "303", d("5")),
            CodigoError.PORCENTAJE_RETENER_NO_COINCIDE);
        rechaza(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "999", d("10")),
            CodigoError.CODIGO_RETENCION_NO_EXISTE);
    }

    @Test
    void testDeberiaAdmitirCualquierPorcentajeDentroDelRangoDeUnCodigoDeRenta() {
        CatalogosSriAFecha conRenta = catalogos(HOY, TARIFAS_IVA, List.of(
            new RetencionRow(RENTA, "338", SIN_INICIO, "Banano", d("1.00"), d("2.00"), null, true)), List.of());
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "338", d("1")));
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "338", d("1.5")));
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "338", d("2")));
        rechaza(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "338", d("2.5")),
            CodigoError.PORCENTAJE_RETENER_NO_COINCIDE);
        rechaza(() -> CatalogosValidador.validarRetencion(conRenta, RENTA, "338", d("0.5")),
            CodigoError.PORCENTAJE_RETENER_NO_COINCIDE);
    }

    @Test
    void testDeberiaValidarSoloElImpuestoDeLaRetencionDeRentaSiNoHayCodigosCargados() {
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(completo, RENTA, "312", d("1.75")));
        rechaza(() -> CatalogosValidador.validarRetencion(completo, "4", "312", d("1")),
            CodigoError.IMPUESTO_RETENER_NO_EXISTE);
    }

    @Test
    void testDeberiaUsarElPorcentajeDeIsdVigenteALaFechaDeEmision() {
        assertDoesNotThrow(() -> CatalogosValidador.validarRetencion(completo, ISD, "4580", d("5")));
        CatalogosSriAFecha en2022 = catalogos(LocalDate.of(2022, 3, 1), TARIFAS_IVA, RETENCIONES, List.of());
        // en 2022 el catálogo de este test no tiene fila vigente para 4580: existe pero no está vigente
        rechaza(() -> CatalogosValidador.validarRetencion(en2022, ISD, "4580", d("5")),
            CodigoError.CODIGO_RETENCION_NO_VIGENTE);
    }

    // ---- codSustento ----

    @Test
    void testDeberiaValidarElSustentoSoloSiElCatalogoEstaCargado() {
        assertDoesNotThrow(() -> CatalogosValidador.validarSustento(completo, "99"));
        CatalogosSriAFecha conSustentos = catalogos(HOY, TARIFAS_IVA, RETENCIONES,
            List.of(new SustentoRow("01", "Crédito tributario", true)));
        assertDoesNotThrow(() -> CatalogosValidador.validarSustento(conSustentos, "01"));
        rechaza(() -> CatalogosValidador.validarSustento(conSustentos, "99"), CodigoError.SUSTENTO_NO_EXISTE);
    }

    // ---- ICE e IRBPNR en el catálogo: versionado por fecha y tipo de tarifa ----

    private static final LocalDate FIN_ENERO_2023 = LocalDate.of(2023, 1, 31);
    private static final LocalDate DESDE_FEBRERO_2023 = LocalDate.of(2023, 2, 1);

    private static final List<TarifaRow> TARIFAS_ICE = List.of(
        new TarifaRow(ICE, "3011", "Cigarrillos rubios", d("0.17"), TipoTarifa.ESPECIFICA, SIN_INICIO, FIN_ENERO_2023, true),
        new TarifaRow(ICE, "3011", "Cigarrillos rubios", d("0.16"), TipoTarifa.ESPECIFICA, DESDE_FEBRERO_2023, null, true),
        new TarifaRow(ICE, "3031", "Bebidas alcohólicas", d("75"), TipoTarifa.PORCENTAJE, SIN_INICIO, null, true),
        new TarifaRow(ICE, "3031", "Bebidas alcohólicas", d("10.00"), TipoTarifa.ESPECIFICA, DESDE_FEBRERO_2023, null, true),
        new TarifaRow("5", "5001", "IRBPNR", d("0.02"), TipoTarifa.ESPECIFICA, SIN_INICIO, null, true));

    @Test
    void testDeberiaResolverUnaTarifaQueCambiaDeValorSegunLaFechaDeEmision() {
        CatalogosSriAFecha enero = catalogos(LocalDate.of(2023, 1, 15), TARIFAS_ICE, RETENCIONES, List.of());
        CatalogosSriAFecha hoy = catalogos(HOY, TARIFAS_ICE, RETENCIONES, List.of());

        assertTarifa("0.17", CatalogosValidador.resolverTarifaConTipo(enero, ICE, "3011", null, null).tarifa());
        assertTarifa("0.16", CatalogosValidador.resolverTarifaConTipo(hoy, ICE, "3011", null, null).tarifa());
    }

    @Test
    void testDeberiaTomarElTipoDeLaTarifaDelCatalogo() {
        assertEquals(TipoTarifa.ESPECIFICA,
            CatalogosValidador.resolverTarifaConTipo(completoConIce(), ICE, "3011", null, null).tipo());
        assertEquals(TipoTarifa.ESPECIFICA,
            CatalogosValidador.resolverTarifaConTipo(completoConIce(), "5", "5001", null, null).tipo());
    }

    @Test
    void testDeberiaPreferirLaModalidadPorcentualSiHayDosYPermitirPedirLaOtra() {
        CatalogosSriAFecha catalogos = completoConIce();

        CatalogosValidador.TarifaResuelta porDefecto =
            CatalogosValidador.resolverTarifaConTipo(catalogos, ICE, "3031", null, null);
        CatalogosValidador.TarifaResuelta especifica =
            CatalogosValidador.resolverTarifaConTipo(catalogos, ICE, "3031", null, TipoTarifa.ESPECIFICA);

        assertEquals(TipoTarifa.PORCENTAJE, porDefecto.tipo());
        assertTarifa("75", porDefecto.tarifa());
        assertEquals(TipoTarifa.ESPECIFICA, especifica.tipo());
        assertTarifa("10.00", especifica.tarifa());
    }

    @Test
    void testDeberiaFallarConCodigoPropioAlPedirUnaModalidadQueElCodigoNoTiene() {
        rechaza(() -> CatalogosValidador.resolverTarifaConTipo(completoConIce(), ICE, "3011", null,
            TipoTarifa.PORCENTAJE), CodigoError.TIPO_TARIFA_NO_VIGENTE);
    }

    @Test
    void testDeberiaRechazarUnCodigoIceFueraDeLaTablaYExigirQueLaTarifaMandadaCoincida() {
        rechaza(() -> CatalogosValidador.resolverTarifaConTipo(completoConIce(), ICE, "9999", null, null),
            CodigoError.PORCENTAJE_IMPUESTO_NO_VIGENTE);
        rechaza(() -> CatalogosValidador.resolverTarifaConTipo(completoConIce(), ICE, "3031", d("50"), null),
            CodigoError.TARIFA_NO_COINCIDE);
    }

    @Test
    void testDeberiaTratarElIrbpnrComoTarifaPorUnidadAunqueSuCatalogoEsteVacio() {
        assertEquals(TipoTarifa.ESPECIFICA,
            CatalogosValidador.resolverTarifaConTipo(completo, "5", "5001", d("0.02"), null).tipo());
    }

    private CatalogosSriAFecha completoConIce() {
        return catalogos(HOY, TARIFAS_ICE, RETENCIONES, List.of());
    }
}
