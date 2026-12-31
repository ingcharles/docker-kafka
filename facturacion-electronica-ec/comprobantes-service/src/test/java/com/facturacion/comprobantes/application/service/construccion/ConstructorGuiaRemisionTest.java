package com.facturacion.comprobantes.application.service.construccion;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import org.junit.jupiter.api.Test;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.CrearGuiaRemisionRequest;
import com.facturacion.comprobantes.application.dto.DestinatarioGuiaRemisionRequest;
import com.facturacion.comprobantes.application.dto.DetalleGuiaRemisionRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * El SRI toma el inicio del transporte como la fecha de emisión de la guía: otra fecha se rechaza antes de emitir. Y el
 * receptor de la guía es el destinatario: sus correos son los del comprobante.
 */
class ConstructorGuiaRemisionTest {

    private final ConstructorGuiaRemision constructor = new ConstructorGuiaRemision(new ConstructorComun());
    private final CatalogosSriAFecha catalogos = new CatalogosSriAFecha(FechasSri.obtenerHoy(), List.of(), List.of(),
        List.of(), List.of(), List.of(), List.of(), List.of());

    private CrearGuiaRemisionRequest guiaConInicio(LocalDate inicio) {
        CrearGuiaRemisionRequest request = new CrearGuiaRemisionRequest();
        request.setFechaIniTransporte(FechasSri.formatearFecha(inicio));
        return request;
    }

    private static final String CORREO_PRIMERO = "primero@ejemplo.com";
    private static final String CORREO_SEGUNDO = "segundo@ejemplo.com";

    private DestinatarioGuiaRemisionRequest destinatarioConCorreo(String correo) {
        DetalleGuiaRemisionRequest detalle = new DetalleGuiaRemisionRequest();
        detalle.setCodigoPrincipal("TAB-02");
        detalle.setDescripcion("Tablet 10 pulgadas");
        detalle.setCantidad(BigDecimal.ONE);
        DestinatarioGuiaRemisionRequest destinatario = new DestinatarioGuiaRemisionRequest();
        destinatario.setIdentificacion("1710034065");
        destinatario.setRazonSocial("Consumidor de Prueba");
        destinatario.setDireccion("Quito");
        destinatario.setMotivoTraslado("Venta");
        destinatario.setCorreo(correo);
        destinatario.setDetalles(List.of(detalle));
        return destinatario;
    }

    private CrearGuiaRemisionRequest guiaConDestinatarios(DestinatarioGuiaRemisionRequest... destinatarios) {
        EmpresaRequest empresa = new EmpresaRequest();
        empresa.setRuc("1722039953001");
        empresa.setRazonSocial("EMPRESA DE PRUEBA");
        empresa.setDireccionMatriz("Quito");
        empresa.setAmbiente("PRUEBAS");
        empresa.setEstablecimiento("001");
        empresa.setPuntoEmision("001");
        CrearGuiaRemisionRequest request = guiaConInicio(FechasSri.obtenerHoy());
        request.setFechaFinTransporte(FechasSri.formatearFecha(FechasSri.obtenerHoy()));
        request.setEmpresa(empresa);
        request.setDestinatarios(List.of(destinatarios));
        return request;
    }

    @Test
    void testDeberiaRechazarUnInicioDeTransporteDeAyerOMananaInformandoLasDosFechas() {
        for (LocalDate otraFecha : List.of(FechasSri.obtenerHoy().minusDays(1), FechasSri.obtenerHoy().plusDays(1))) {
            ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
                () -> constructor.construir(guiaConInicio(otraFecha), 1L, catalogos));

            assertEquals(CodigoError.GUIA_INICIO_TRANSPORTE_NO_ES_LA_EMISION, error.getCodigo());
            assertEquals(true, error.getMessage().contains(FechasSri.formatearFecha(otraFecha)));
            assertEquals(true, error.getMessage().contains(FechasSri.formatearFecha(FechasSri.obtenerHoy())));
        }
    }

    @Test
    void testDeberiaRechazarUnTransporteQueTerminaAntesDeEmpezar() {
        CrearGuiaRemisionRequest request = guiaConDestinatarios(destinatarioConCorreo(null));
        request.setFechaFinTransporte(FechasSri.formatearFecha(FechasSri.obtenerHoy().minusDays(1)));

        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> constructor.construir(request, 1L, catalogos));

        assertEquals(CodigoError.GUIA_FIN_TRANSPORTE_ANTES_DEL_INICIO, error.getCodigo());
    }

    @Test
    void testDeberiaRechazarUnDocumentoSustentoConFechaFutura() {
        DestinatarioGuiaRemisionRequest destinatario = destinatarioConCorreo(null);
        destinatario.setFechaEmisionDocSustento(FechasSri.formatearFecha(FechasSri.obtenerHoy().plusDays(1)));

        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> constructor.construir(guiaConDestinatarios(destinatario), 1L, catalogos));

        assertEquals(CodigoError.FECHA_DOC_SUSTENTO_FUTURA, error.getCodigo());
    }

    @Test
    void testDeberiaJuntarSinRepetirLosCorreosDeLosDestinatariosEnElCorreoDelComprobante() {
        Comprobante guia = constructor.construir(guiaConDestinatarios(destinatarioConCorreo(CORREO_PRIMERO),
            destinatarioConCorreo(CORREO_PRIMERO.toUpperCase()), destinatarioConCorreo(CORREO_SEGUNDO)), 1L, catalogos)
            .await().indefinitely();

        assertEquals(CORREO_PRIMERO + "," + CORREO_SEGUNDO, guia.getCompradorCorreo());
        assertEquals(CORREO_PRIMERO, guia.getDestinatarios().get(0).getCorreo());
        assertEquals(CORREO_PRIMERO.toUpperCase(), guia.getDestinatarios().get(1).getCorreo());
        assertEquals(CORREO_SEGUNDO, guia.getDestinatarios().get(2).getCorreo());
    }

    @Test
    void testDeberiaDejarElCorreoVacioCuandoNingunDestinatarioLoTiene() {
        Comprobante guia = constructor.construir(guiaConDestinatarios(destinatarioConCorreo(null),
            destinatarioConCorreo("  ")), 1L, catalogos).await().indefinitely();

        assertNull(guia.getCompradorCorreo());
        assertNull(guia.getDestinatarios().get(0).getCorreo());
        assertNull(guia.getDestinatarios().get(1).getCorreo());
    }

    @Test
    void testDeberiaRechazarElCorreoInvalidoDeUnDestinatarioInformandoCualEs() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> constructor.construir(guiaConDestinatarios(destinatarioConCorreo(CORREO_PRIMERO),
                destinatarioConCorreo("sin-arroba")), 1L, catalogos));

        assertEquals(CodigoError.CORREO_INVALIDO, error.getCodigo());
        assertEquals(true, error.getMessage().contains("destinatarios[1].correo"));
    }

    @Test
    void testDeberiaRechazarMasCorreosEnTotalQueElMaximoPorComprobante() {
        ErrorNegocioException error = assertThrows(ErrorNegocioException.class,
            () -> constructor.construir(guiaConDestinatarios(destinatarioConCorreo("a@ejemplo.com,b@ejemplo.com"),
                destinatarioConCorreo("c@ejemplo.com,d@ejemplo.com")), 1L, catalogos));

        assertEquals(CodigoError.CORREOS_EXCEDEN_MAXIMO, error.getCodigo());
    }
}
