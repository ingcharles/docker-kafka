package com.facturacion.comprobantes.domain.service;

import static org.junit.jupiter.api.Assertions.assertEquals;

import java.math.BigDecimal;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.domain.model.vo.Impuesto;

class TotalesComprobanteTest {

    private static Impuesto crearImpuesto(String codigo, String codigoPorcentaje, String tarifa, String base, String valor) {
        return new Impuesto(codigo, codigoPorcentaje, new BigDecimal(tarifa), new BigDecimal(base), new BigDecimal(valor));
    }

    private static DetalleComprobante crearDetalle(Impuesto... impuestos) {
        DetalleComprobante detalle = new DetalleComprobante();
        detalle.setImpuestos(List.of(impuestos));
        return detalle;
    }

    private static List<String> resumir(DetalleComprobante... detalles) {
        Comprobante comprobante = new Comprobante();
        comprobante.setDetalles(List.of(detalles));
        comprobante.setSubtotalSinImpuestos(new BigDecimal("100.00"));
        comprobante.setTotalDescuento(new BigDecimal("0.00"));
        comprobante.setImporteTotal(new BigDecimal("115.00"));
        return TotalesComprobante.calcular(comprobante).stream()
            .map(total -> total.etiqueta() + "=" + total.valor().stripTrailingZeros().toPlainString())
            .toList();
    }

    @Test
    void testDeberiaMostrarSiempreElSubtotalCeroYElIceAunqueNoHayaValores() {
        List<String> filas = resumir(crearDetalle(crearImpuesto("2", "4", "15", "100.00", "15.00")));

        assertEquals(List.of("SUBTOTAL 15%=100", "SUBTOTAL 0%=0", "SUBTOTAL SIN IMPUESTOS=100", "DESCUENTO=0",
            "ICE=0", "IVA 15%=15", "PROPINA=0", "VALOR TOTAL=115"), filas);
    }

    @Test
    void testDeberiaSumarPorTarifaAunqueVenganConDistintosDecimales() {
        List<String> filas = resumir(crearDetalle(crearImpuesto("2", "4", "15.00", "40.00", "6.00")),
            crearDetalle(crearImpuesto("2", "4", "15", "60.00", "9.00")));

        assertEquals("SUBTOTAL 15%=100", filas.get(0));
        assertEquals("IVA 15%=15", filas.get(5));
    }

    @Test
    void testDeberiaQuitarElIceDeLaBaseImpresaDelIva() {
        List<String> filas = resumir(crearDetalle(crearImpuesto("3", "3011", "10", "100.00", "10.00"),
            crearImpuesto("2", "4", "15", "110.00", "16.50")));

        assertEquals("SUBTOTAL 15%=100", filas.get(0));
        assertEquals(true, filas.contains("ICE=10"));
    }

    @Test
    void testDeberiaSepararNoObjetoYExentoSoloCuandoTienenValor() {
        List<String> filas = resumir(crearDetalle(crearImpuesto("2", "6", "0", "30.00", "0")),
            crearDetalle(crearImpuesto("2", "7", "0", "70.00", "0")));

        assertEquals(true, filas.contains("SUBTOTAL NO OBJETO DE IVA=30"));
        assertEquals(true, filas.contains("SUBTOTAL EXENTO DE IVA=70"));
        assertEquals("SUBTOTAL 0%=0", filas.get(0));
    }
}
