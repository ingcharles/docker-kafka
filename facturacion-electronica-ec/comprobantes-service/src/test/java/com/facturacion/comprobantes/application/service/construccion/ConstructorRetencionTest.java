package com.facturacion.comprobantes.application.service.construccion;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.CrearRetencionRequest;
import com.facturacion.comprobantes.application.dto.DocumentoSustentoRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.application.dto.RetencionLineaRequest;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.shared.error.CodigoError;

class ConstructorRetencionTest {

    private static final LocalDate HOY = FechasSri.obtenerHoy();

    private final ConstructorRetencion constructor = new ConstructorRetencion(new ConstructorComun());
    private final CatalogosSriAFecha catalogos = new CatalogosSriAFecha(HOY, List.of(), List.of(), List.of(), List.of(),
        List.of(), List.of(), List.of());

    private static RetencionLineaRequest crearLinea(String base, String porcentaje, String valor) {
        RetencionLineaRequest linea = new RetencionLineaRequest();
        linea.setCodigo("1");
        linea.setCodigoRetencion("312");
        linea.setBaseImponible(new BigDecimal(base));
        linea.setPorcentajeRetener(new BigDecimal(porcentaje));
        linea.setValorRetenido(new BigDecimal(valor));
        return linea;
    }

    private static DocumentoSustentoRequest crearDocumento(LocalDate fecha, RetencionLineaRequest... lineas) {
        DocumentoSustentoRequest documento = new DocumentoSustentoRequest();
        documento.setCodSustento("01");
        documento.setDocSustentoCodigo("01");
        documento.setDocSustentoNumero("001001000000123");
        documento.setDocSustentoFecha(FechasSri.formatearFecha(fecha));
        documento.setTotalSinImpuestos(new BigDecimal("100.00"));
        documento.setImporteTotal(new BigDecimal("115.00"));
        documento.setImpuestos(List.of());
        documento.setRetenciones(List.of(lineas));
        documento.setPagos(List.of());
        return documento;
    }

    private Comprobante construir(DocumentoSustentoRequest... documentos) {
        EmpresaRequest empresa = new EmpresaRequest();
        empresa.setRuc("1722039953001");
        empresa.setRazonSocial("EMPRESA DE PRUEBA");
        empresa.setDireccionMatriz("Quito");
        empresa.setAmbiente("PRUEBAS");
        empresa.setEstablecimiento("001");
        empresa.setPuntoEmision("001");
        CrearRetencionRequest request = new CrearRetencionRequest();
        request.setEmpresa(empresa);
        request.setSujetoRetenidoTipoIdentificacion("05");
        request.setSujetoRetenidoIdentificacion("1710034065");
        request.setSujetoRetenidoRazonSocial("Proveedor de Prueba");
        request.setPeriodoFiscal("12/2026");
        request.setDocumentosSustento(List.of(documentos));
        return constructor.construir(request, 1L, catalogos).await().atMost(Duration.ofSeconds(5));
    }

    @Test
    void testDeberiaSumarLoRetenidoDeTodosLosDocumentos() {
        Comprobante retencion = construir(crearDocumento(HOY, crearLinea("100.00", "1", "1.00")),
            crearDocumento(HOY.minusDays(1), crearLinea("100.00", "2", "2.00"), crearLinea("15.00", "30", "4.50")));

        assertEquals(new BigDecimal("7.50"), retencion.getImporteTotal());
        assertEquals(new BigDecimal("215.00"), retencion.getSubtotalSinImpuestos());
        assertEquals(3, retencion.getDetalles().size());
        assertEquals(2, retencion.getDocumentosSustento().size());
        assertEquals("NO", retencion.getParteRelacionada());
    }

    @Test
    void testDeberiaRechazarUnValorRetenidoQueNoCorrespondeALaBaseYElPorcentaje() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> construir(crearDocumento(HOY, crearLinea("100.00", "2", "3.00"))));

        assertEquals(CodigoError.VALOR_RETENIDO_INCORRECTO, error.getCodigo());
    }

    @Test
    void testDeberiaRechazarUnDocumentoSustentoConFechaFutura() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> construir(crearDocumento(HOY.plusDays(1), crearLinea("100.00", "1", "1.00"))));

        assertEquals(CodigoError.FECHA_DOC_SUSTENTO_FUTURA, error.getCodigo());
    }
}
