package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;

import com.facturacion.comprobantes.application.service.ControlContableService.FilaImpuesto;
import com.facturacion.comprobantes.application.service.ControlContableService.FilaTotales;
import com.facturacion.comprobantes.domain.port.EventoSaliente;

class ControlContableServiceTest {

    private static final String RUC = "1790012345001";
    private static final String OTRO_RUC = "1790099999001";
    private final ObjectMapper mapper = new ObjectMapper().findAndRegisterModules().disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    private final ControlContableService servicio = new ControlContableService(null, null, new EventosContables(mapper));

    private static FilaTotales totales(String ruc, String tipo, boolean anulado, long cantidad, String subtotal, String total) {
        return new FilaTotales(ruc, tipo, "PRODUCCION", anulado, cantidad, new BigDecimal(subtotal), new BigDecimal(total));
    }

    private static FilaImpuesto impuesto(String ruc, String tipo, boolean anulado, String codigoPorcentaje, String base,
            String valor) {
        return new FilaImpuesto(ruc, tipo, "PRODUCCION", anulado, "2", codigoPorcentaje, new BigDecimal(base),
            new BigDecimal(valor));
    }

    @Test
    void testDeberiaPublicarUnEventoPorEmpresaTipoYAmbienteConLosEmitidosYLosAnuladosJuntos() throws Exception {
        List<FilaTotales> filas = List.of(totales(RUC, "FACTURA", false, 10, "1000.00", "1150.00"),
            totales(RUC, "FACTURA", true, 1, "100.00", "115.00"), totales(RUC, "NOTA_CREDITO", false, 2, "50.00", "57.50"),
            totales(OTRO_RUC, "FACTURA", false, 3, "30.00", "34.50"));
        List<FilaImpuesto> impuestos = List.of(impuesto(RUC, "FACTURA", false, "4", "1000.00", "150.00"),
            impuesto(RUC, "FACTURA", true, "4", "100.00", "15.00"));

        Map<String, List<EventoSaliente>> porEmpresa = servicio.armarEventos(LocalDate.of(2026, 12, 5), filas, impuestos);

        assertEquals(2, porEmpresa.size());
        assertEquals(2, porEmpresa.get(RUC).size());
        JsonNode factura = mapper.readTree(porEmpresa.get(RUC).get(0).payload());
        assertEquals("FACTURA", factura.get("tipoComprobante").asText());
        assertEquals("2026-12-05", factura.get("fechaEmision").asText());
        assertEquals(10, factura.get("emitidos").get("cantidad").asLong());
        assertEquals(0, new BigDecimal("1150.00").compareTo(factura.get("emitidos").get("importeTotal").decimalValue()));
        assertEquals(1, factura.get("anulados").get("cantidad").asLong());
        assertEquals("4", factura.get("emitidos").get("impuestos").get(0).get("codigoPorcentaje").asText());
        assertEquals(1, factura.get("anulados").get("impuestos").size());
    }

    @Test
    void testDeberiaPublicarCeroAnuladosCuandoElGrupoNoTieneAnulaciones() throws Exception {
        List<FilaTotales> filas = List.of(totales(RUC, "FACTURA", false, 4, "400.00", "460.00"));

        Map<String, List<EventoSaliente>> porEmpresa = servicio.armarEventos(LocalDate.of(2026, 12, 5), filas, List.of());

        JsonNode evento = mapper.readTree(porEmpresa.get(RUC).get(0).payload());
        assertEquals(0, evento.get("anulados").get("cantidad").asLong());
        assertTrue(evento.get("anulados").get("impuestos").isEmpty());
    }

    @Test
    void testDeberiaNoPublicarNadaSiElDiaNoTuvoComprobantes() {
        assertTrue(servicio.armarEventos(LocalDate.of(2026, 12, 5), List.of(), List.of()).isEmpty());
    }

    @Test
    void testDeberiaExcluirLaGuiaDeRemisionYContarSoloLosEstadosContablesEnLaConsulta() {
        assertTrue(ControlContableService.SQL_TOTALES.contains("<> 'GUIA_REMISION'"));
        assertTrue(ControlContableService.SQL_TOTALES.contains("'AUTORIZADO', 'NOTIFICADO', 'ANULADO'"));
        assertTrue(ControlContableService.SQL_IMPUESTOS.contains("coalesce(di.codigo_retencion, di.codigo_porcentaje)"));
    }
}
