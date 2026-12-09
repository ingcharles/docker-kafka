package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;

import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.event.ComprobanteContableEventMessage;
import com.facturacion.comprobantes.application.event.ControlComprobantesEventMessage.Totales;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;
import com.facturacion.comprobantes.domain.model.vo.Pago;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

class EventosContablesTest {

    private static final BigDecimal QUINCE = new BigDecimal("15.00");
    private final ObjectMapper mapper = new ObjectMapper().findAndRegisterModules().disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS);
    private final EventosContables eventos = new EventosContables(mapper);

    private static Impuesto iva(String base, String valor) {
        return new Impuesto("2", "4", QUINCE, new BigDecimal(base), new BigDecimal(valor));
    }

    private static DetalleComprobante linea(Impuesto... impuestos) {
        return new DetalleComprobante(UUID.randomUUID(), UUID.randomUUID(), "A1", null, "Producto", new BigDecimal("2"),
            new BigDecimal("50"), BigDecimal.ZERO, List.of(impuestos));
    }

    private Comprobante factura() {
        Comprobante comprobante = new Comprobante();
        comprobante.setId(UUID.randomUUID());
        comprobante.setTipoComprobante(TipoComprobante.FACTURA);
        comprobante.setEmpresaRuc("1790012345001");
        comprobante.setEstablecimiento("001");
        comprobante.setPuntoEmision("002");
        comprobante.setSecuencial("000000123");
        comprobante.setClaveAcceso("1".repeat(49));
        comprobante.setNumeroAutorizacion("2".repeat(49));
        comprobante.setAmbiente(AmbienteSri.PRODUCCION);
        comprobante.setFechaEmision(FechasSri.obtenerInicioDelDia(LocalDate.of(2026, 12, 5)).plusSeconds(3600));
        comprobante.setFechaAutorizacion(Instant.parse("2026-12-06T01:10:11Z"));
        comprobante.setMoneda("USD");
        comprobante.setCompradorTipoIdentificacion("04");
        comprobante.setCompradorIdentificacion("0990011223001");
        comprobante.setCompradorRazonSocial("Comprador S.A.");
        comprobante.setCompradorCorreo("no-debe-salir@example.com");
        comprobante.setSubtotalSinImpuestos(new BigDecimal("200.00"));
        comprobante.setTotalDescuento(BigDecimal.ZERO);
        comprobante.setImporteTotal(new BigDecimal("230.00"));
        comprobante.setEstado(EstadoComprobante.AUTORIZADO);
        comprobante.setPagos(List.of(new Pago("20", new BigDecimal("230.00"), "30", "Dias")));
        comprobante.setDetalles(List.of(linea(iva("100.00", "15.00")), linea(iva("100.00", "15.00"))));
        return comprobante;
    }

    private ComprobanteContableEventMessage leer(EventoSaliente evento) throws Exception {
        return mapper.readValue(evento.payload(), ComprobanteContableEventMessage.class);
    }

    @Test
    void testDeberiaPublicarLaFotoFiscalCompletaEnElTopicoContableConElComprobanteComoClave() throws Exception {
        Comprobante comprobante = factura();

        EventoSaliente evento = eventos.construirEventoContabilizable(comprobante);
        ComprobanteContableEventMessage mensaje = leer(evento);

        assertEquals(ConstantesMensajeria.COMPROBANTE_CONTABLE_EVENTS_TOPIC, evento.topic());
        assertEquals(comprobante.getId(), evento.aggregateId());
        assertEquals(ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CONTABILIZABLE, mensaje.eventType());
        assertEquals(ConstantesMensajeria.VERSION_EVENTO_CONTABILIZABLE, mensaje.version());
        assertEquals("FACTURA", mensaje.tipoComprobante());
        assertEquals("01", mensaje.codigoTipoComprobante());
        assertEquals("PRODUCCION", mensaje.ambiente());
        assertEquals(LocalDate.of(2026, 12, 5), mensaje.fechaEmision());
        assertEquals("0990011223001", mensaje.comprador().identificacion());
        assertEquals(new BigDecimal("230.00"), mensaje.importeTotal());
        assertEquals(1, mensaje.pagos().size());
        assertEquals(2, mensaje.detalles().size());
        assertNull(mensaje.motivoAnulacion());
    }

    @Test
    void testDeberiaSumarLosImpuestosDeLasLineasPorCodigoYPorcentaje() throws Exception {
        Comprobante comprobante = factura();
        comprobante.setDetalles(List.of(linea(iva("100.00", "15.00")), linea(iva("50.00", "7.50"),
            new Impuesto("2", "0", BigDecimal.ZERO, new BigDecimal("30.00"), BigDecimal.ZERO))));

        List<ComprobanteContableEventMessage.ImpuestoContable> impuestos = leer(eventos.construirEventoContabilizable(comprobante))
            .impuestos();

        assertEquals(2, impuestos.size());
        assertEquals(new BigDecimal("150.00"), impuestos.get(0).baseImponible());
        assertEquals(new BigDecimal("22.50"), impuestos.get(0).valor());
        assertEquals("0", impuestos.get(1).codigoPorcentaje());
    }

    @Test
    void testDeberiaNoLlevarCorreoNiDireccionDelComprador() {
        String json = eventos.construirEventoContabilizable(factura()).payload();

        assertFalse(json.contains("no-debe-salir@example.com"));
        assertFalse(json.toLowerCase().contains("correo"));
        assertFalse(json.toLowerCase().contains("direccion"));
    }

    @Test
    void testDeberiaPublicarLaAnulacionConElMismoCuerpoVersionDosYElMotivo() throws Exception {
        Comprobante comprobante = factura();
        comprobante.setEstado(EstadoComprobante.ANULADO);
        comprobante.setMotivoAnulacion("Error en el comprador");
        comprobante.setAnuladoEn(Instant.parse("2026-12-07T05:00:00Z"));

        ComprobanteContableEventMessage mensaje = leer(eventos.construirEventoAnulado(comprobante));

        assertEquals(ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO, mensaje.eventType());
        assertEquals(ConstantesMensajeria.VERSION_EVENTO_ANULADO, mensaje.version());
        assertEquals("Error en el comprador", mensaje.motivoAnulacion());
        assertEquals(Instant.parse("2026-12-07T05:00:00Z"), mensaje.anuladoEn());
        assertEquals(2, mensaje.detalles().size());
    }

    @Test
    void testDeberiaLlevarElDocumentoModificadoDeUnaNotaDeCredito() throws Exception {
        Comprobante comprobante = factura();
        comprobante.setTipoComprobante(TipoComprobante.NOTA_CREDITO);
        comprobante.setDocModificadoTipo("01");
        comprobante.setDocModificadoNumero("001-002-000000100");
        comprobante.setDocModificadoFecha(comprobante.getFechaEmision());
        comprobante.setMotivo("Devolución");

        ComprobanteContableEventMessage mensaje = leer(eventos.construirEventoContabilizable(comprobante));

        assertEquals("001-002-000000100", mensaje.docModificado().numero());
        assertEquals(LocalDate.of(2026, 12, 5), mensaje.docModificado().fecha());
        assertEquals("Devolución", mensaje.motivo());
    }

    @Test
    void testDeberiaNoConsiderarContableUnaGuiaDeRemision() {
        Comprobante guia = factura();
        guia.setTipoComprobante(TipoComprobante.GUIA_REMISION);

        assertFalse(EventosContables.esContable(guia));
        assertTrue(EventosContables.esContable(factura()));
    }

    @Test
    void testDeberiaUsarUnaClaveEstablePorEmpresaYUnEventIdNuevoEnCadaControl() throws Exception {
        Totales vacio = new Totales(0, BigDecimal.ZERO, BigDecimal.ZERO, List.of());
        LocalDate dia = LocalDate.of(2026, 12, 5);

        EventoSaliente uno = eventos.construirEventoControl("1790012345001", dia, "FACTURA", "PRODUCCION", vacio, vacio);
        EventoSaliente otro = eventos.construirEventoControl("1790012345001", dia, "FACTURA", "PRODUCCION", vacio, vacio);

        assertEquals(uno.aggregateId(), otro.aggregateId());
        assertEquals(ConstantesMensajeria.EVENT_TYPE_CONTROL_COMPROBANTES, uno.eventType());
        assertEquals(ConstantesMensajeria.COMPROBANTE_CONTABLE_EVENTS_TOPIC, uno.topic());
        assertNotEquals(mapper.readTree(uno.payload()).get("eventId"), mapper.readTree(otro.payload()).get("eventId"));
    }
}
