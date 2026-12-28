package com.facturacion.comprobantes.infrastructure.xml;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.RegimenRimpe;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.model.vo.CampoAdicional;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;
import com.facturacion.comprobantes.domain.model.vo.Pago;

/** El XML de la factura lleva lo que exigen los anexos 21, 22, 24 y 26 de la ficha del SRI y sigue siendo válido contra el XSD. */
class GeneradorXmlFacturaTest {

    private static final String CLAVE = "1411202601019007200200120239190001940680194996110";

    private final GeneradorXmlFactura generador = new GeneradorXmlFactura();
    private final XsdValidador validador = new XsdValidador();

    private static Comprobante factura() {
        DetalleComprobante detalle = new DetalleComprobante(UUID.randomUUID(), null, "5JNJ00K", null,
            "CARRITO BASICO", new BigDecimal("5"), new BigDecimal("1.99"), new BigDecimal("0.30"),
            List.of(new Impuesto("2", "4", new BigDecimal("15"), new BigDecimal("9.65"), new BigDecimal("1.45"))));
        Comprobante comprobante = new Comprobante();
        comprobante.setId(UUID.randomUUID());
        comprobante.setTipoComprobante(TipoComprobante.FACTURA);
        comprobante.setClaveAcceso(CLAVE);
        comprobante.setAmbiente(AmbienteSri.PRUEBAS);
        comprobante.setEstablecimiento("023");
        comprobante.setPuntoEmision("919");
        comprobante.setSecuencial("000194068");
        comprobante.setEmpresaRuc("0190072002001");
        comprobante.setEmpresaRazonSocial("EMPRESA DE PRUEBA CIA LTDA");
        comprobante.setEmpresaDireccionMatriz("AV. PRINCIPAL S/N");
        comprobante.setEmpresaObligadoContabilidad(true);
        comprobante.setFechaEmision(Instant.parse("2026-11-14T15:00:00Z"));
        comprobante.setCompradorTipoIdentificacion("05");
        comprobante.setCompradorIdentificacion("1710034065");
        comprobante.setCompradorRazonSocial("CONSUMIDOR DE PRUEBA");
        comprobante.setSubtotalSinImpuestos(new BigDecimal("9.65"));
        comprobante.setTotalDescuento(new BigDecimal("0.30"));
        comprobante.setImporteTotal(new BigDecimal("11.10"));
        comprobante.setMoneda("DOLAR");
        comprobante.setEstado(EstadoComprobante.BORRADOR);
        comprobante.setDetalles(List.of(detalle));
        comprobante.setPagos(List.of(new Pago("01", new BigDecimal("11.10"), null, null)));
        return comprobante;
    }

    @Test
    void testDeberiaEscribirAgenteDeRetencionYRegimenRimpeAlFinalDeInfoTributariaEnEseOrden() {
        Comprobante comprobante = factura();
        comprobante.setEmpresaAgenteRetencion("3257");
        comprobante.setEmpresaRegimenRimpe(RegimenRimpe.RIMPE);
        comprobante.setEmpresaLeyendaRimpe("CONTRIBUYENTE RÉGIMEN RIMPE");

        String xml = generador.generar(comprobante);

        assertTrue(xml.contains("<agenteRetencion>3257</agenteRetencion>"));
        assertTrue(xml.contains("<contribuyenteRimpe>CONTRIBUYENTE RÉGIMEN RIMPE</contribuyenteRimpe>"));
        assertTrue(xml.indexOf("<dirMatriz>") < xml.indexOf("<agenteRetencion>"));
        assertTrue(xml.indexOf("<agenteRetencion>") < xml.indexOf("<contribuyenteRimpe>"));
        assertTrue(xml.indexOf("<contribuyenteRimpe>") < xml.indexOf("</infoTributaria>"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }

    @Test
    void testDeberiaUsarLaLeyendaPropiaDeNegocioPopularYValidarContraElXsd() {
        Comprobante comprobante = factura();
        comprobante.setEmpresaRegimenRimpe(RegimenRimpe.NEGOCIO_POPULAR);
        comprobante.setEmpresaLeyendaRimpe("CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE");

        String xml = generador.generar(comprobante);

        assertTrue(xml.contains("<contribuyenteRimpe>CONTRIBUYENTE NEGOCIO POPULAR - RÉGIMEN RIMPE</contribuyenteRimpe>"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }

    @Test
    void testDeberiaEscribirLaPlacaEntreMonedaYPagosYValidarContraElXsd() {
        Comprobante comprobante = factura();
        comprobante.setPlaca("PCM4567");

        String xml = generador.generar(comprobante);

        assertTrue(xml.contains("<placa>PCM4567</placa>"));
        assertTrue(xml.indexOf("<moneda>") < xml.indexOf("<placa>"));
        assertTrue(xml.indexOf("<placa>") < xml.indexOf("<pagos>"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }

    @Test
    void testDeberiaEscribirElPrecioSinSubsidioEntrePrecioUnitarioYDescuentoYValidarContraElXsd() {
        Comprobante comprobante = factura();
        comprobante.getDetalles().get(0).setPrecioSinSubsidio(new BigDecimal("2.50"));

        String xml = generador.generar(comprobante);

        assertTrue(xml.contains("<precioSinSubsidio>2.50</precioSinSubsidio>"));
        assertTrue(xml.indexOf("<precioUnitario>") < xml.indexOf("<precioSinSubsidio>"));
        assertTrue(xml.indexOf("<precioSinSubsidio>") < xml.indexOf("<descuento>"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }

    @Test
    void testDeberiaOmitirLaEtiquetaSiNoHayPrecioSinSubsidio() {
        assertFalse(generador.generar(factura()).contains("precioSinSubsidio"));
    }

    @Test
    void testDeberiaOmitirLaEtiquetaSiNoHayPlaca() {
        String xml = generador.generar(factura());

        assertFalse(xml.contains("<placa>"));
    }

    @Test
    void testDeberiaOmitirLasEtiquetasSiNoHayAgenteNiRimpe() {
        String xml = generador.generar(factura());

        assertFalse(xml.contains("agenteRetencion"));
        assertFalse(xml.contains("contribuyenteRimpe"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }

    @Test
    void testDeberiaEscribirGranContribuyenteComoCampoAdicionalConLaLeyendaComoNombreYLaResolucionComoValor() {
        Comprobante comprobante = factura();
        comprobante.setEmpresaEsGranContribuyente(true);
        comprobante.setEmpresaNumeroResolucionGranContribuyente("NAC-GCFOIOC21-00000868-E");
        comprobante.setProveedorRuc("1719369561001");
        comprobante.setCamposAdicionales(List.of(new CampoAdicional("Lugar Venta", "CORAL")));

        String xml = generador.generar(comprobante);

        assertTrue(xml.contains("<campoAdicional nombre=\"Gran Contribuyente\">NAC-GCFOIOC21-00000868-E</campoAdicional>"));
        assertTrue(xml.contains("<campoAdicional nombre=\"RUC Proveedor\">1719369561001</campoAdicional>"));
        assertTrue(xml.indexOf("Gran Contribuyente") < xml.indexOf("RUC Proveedor"));
        assertTrue(xml.indexOf("RUC Proveedor") < xml.indexOf("Lugar Venta"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }

    @Test
    void testDeberiaEscribirLosDetallesAdicionalesDeLaLineaEntreElPrecioTotalYLosImpuestos() {
        Comprobante comprobante = factura();
        comprobante.getDetalles().get(0).setDetallesAdicionales(
            List.of(new CampoAdicional("Medida", "UN"), new CampoAdicional("Centro Logistico", "23")));

        String xml = generador.generar(comprobante);

        assertTrue(xml.contains("<detAdicional nombre=\"Medida\" valor=\"UN\"/>"));
        assertTrue(xml.contains("<detAdicional nombre=\"Centro Logistico\" valor=\"23\"/>"));
        assertTrue(xml.indexOf("<precioTotalSinImpuesto>") < xml.indexOf("<detallesAdicionales>"));
        assertTrue(xml.indexOf("</detallesAdicionales>") < xml.indexOf("<impuestos>"));
        assertDoesNotThrow(() -> validador.validar(TipoComprobante.FACTURA, xml));
    }
}
