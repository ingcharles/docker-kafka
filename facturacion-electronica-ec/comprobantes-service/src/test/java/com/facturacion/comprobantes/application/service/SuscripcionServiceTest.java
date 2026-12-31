package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ApiException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.dto.ComprobanteResponse;
import com.facturacion.comprobantes.application.dto.CrearFacturaRequest;
import com.facturacion.comprobantes.application.dto.CrearSuscripcionRequest;
import com.facturacion.comprobantes.application.dto.EmpresaRequest;
import com.facturacion.comprobantes.application.dto.RegistrarPagoSuscripcionRequest;
import com.facturacion.comprobantes.application.dto.ResultadoEmision;
import com.facturacion.comprobantes.application.dto.SuscripcionResponse;
import com.facturacion.comprobantes.application.mapper.EmisorPlanesMapperImpl;
import com.facturacion.comprobantes.application.mapper.FacturaDePlanMapper;
import com.facturacion.comprobantes.application.mapper.SuscripcionResponseMapperImpl;
import com.facturacion.comprobantes.domain.model.entity.EstablecimientoLocal;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.enums.PeriodicidadPlan;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;
import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;
import com.facturacion.comprobantes.domain.model.vo.Plan;
import com.facturacion.comprobantes.domain.repository.EmisorPlanesRepository;
import com.facturacion.comprobantes.domain.repository.EstablecimientoLocalRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;

class SuscripcionServiceTest {

    private static final String RUC = "1790000000001";
    private static final String RUC_PLATAFORMA = "1791111111001";
    private static final String TRANSFERENCIA = "20";
    private static final LocalDate HOY = FechasSri.obtenerHoy();
    private static final UUID USUARIO = UUID.randomUUID();

    private final SuscripcionesEnMemoria suscripciones = new SuscripcionesEnMemoria();
    private final Map<String, Plan> planes = new HashMap<>();
    private final List<CrearFacturaRequest> facturas = new ArrayList<>();
    private final List<String> clavesDeFactura = new ArrayList<>();
    /** Código de establecimiento de {@link #RUC} y si está activo. */
    private final Map<String, Boolean> establecimientos = new TreeMap<>(Map.of("001", true, "002", true, "003", false));
    private EmisorPlanes emisor;
    private SuscripcionService service;

    private static <T> T esperar(Uni<T> uni) {
        return uni.await().atMost(Duration.ofSeconds(5));
    }

    private static EmisorPlanes crearEmisor() {
        return new EmisorPlanes(RUC_PLATAFORMA, "Plataforma", null, "Quito", null, false, false, null, false, null, null,
            null, "PRUEBAS", "001", "001", USUARIO, null);
    }

    private static Plan crearPlan(String codigo, int cupo, String precio, String iva, boolean activo) {
        return new Plan(codigo, "Plan " + codigo, "Pyme", PeriodicidadPlan.MENSUAL, cupo, new BigDecimal(precio), iva, activo);
    }

    private static CatalogosSriAFecha crearCatalogos() {
        return new CatalogosSriAFecha(HOY,
            List.of(new CatalogosSriAFecha.FormaPagoRow(TRANSFERENCIA, "Transferencia", HOY.minusYears(1), null, true)),
            List.of(),
            List.of(new CatalogosSriAFecha.TarifaRow("2", "4", "IVA 15%", new BigDecimal("15"), null, HOY.minusYears(1),
                null, true)),
            List.of(), List.of(), List.of(), List.of());
    }

    private EmisorPlanesRepository crearEmisores() {
        return new EmisorPlanesRepository() {
            @Override
            public Uni<EmisorPlanes> find() {
                return Uni.createFrom().item(emisor);
            }

            @Override
            public Uni<EmisorPlanes> guardar(EmisorPlanes nuevo) {
                emisor = nuevo;
                return Uni.createFrom().item(nuevo);
            }
        };
    }

    private EstablecimientoLocalRepository crearEstablecimientos() {
        return new EstablecimientoLocalRepository() {
            @Override
            public Uni<EstablecimientoLocal> insertarOActualizar(EstablecimientoLocal establecimiento) {
                return Uni.createFrom().item(establecimiento);
            }

            @Override
            public Uni<EstablecimientoLocal> findByRucAndCodigo(String ruc, String codigo) {
                return Uni.createFrom().item(RUC.equals(ruc) && establecimientos.containsKey(codigo)
                    ? armarEstablecimiento(codigo) : null);
            }

            @Override
            public Uni<List<EstablecimientoLocal>> findActivosByRuc(String ruc) {
                return Uni.createFrom().item(establecimientos.keySet().stream()
                    .filter(codigo -> RUC.equals(ruc) && establecimientos.get(codigo))
                    .map(codigo -> armarEstablecimiento(codigo))
                    .toList());
            }
        };
    }

    private EstablecimientoLocal armarEstablecimiento(String codigo) {
        EstablecimientoLocal establecimiento = new EstablecimientoLocal();
        establecimiento.setRuc(RUC);
        establecimiento.setCodigo(codigo);
        establecimiento.setActivo(establecimientos.get(codigo));
        return establecimiento;
    }

    /** El facturador de mentira: anota la factura que le piden y devuelve un comprobante con id. */
    private FacturadorPlanes crearFacturador() {
        return (factura, claveIdempotencia, emitidoPor) -> {
            facturas.add(factura);
            clavesDeFactura.add(claveIdempotencia);
            ComprobanteResponse comprobante = new ComprobanteResponse();
            comprobante.setId(UUID.randomUUID());
            return Uni.createFrom().item(new ResultadoEmision(comprobante, false));
        };
    }

    @BeforeEach
    void preparar() {
        emisor = crearEmisor();
        planes.put("PYME", crearPlan("PYME", 2, "10.00", "4", true));
        planes.put("CORTESIA", crearPlan("CORTESIA", 5, "0.00", "4", true));
        planes.put("BAJA", crearPlan("BAJA", 5, "10.00", "4", false));
        planes.put("SIN_IVA", crearPlan("SIN_IVA", 5, "10.00", "9", true));
        service = new SuscripcionService(suscripciones, codigo -> Uni.createFrom().item(planes.get(codigo)), crearEmisores(),
            crearEstablecimientos(), fecha -> Uni.createFrom().item(crearCatalogos()), crearFacturador(), new SuscripcionResponseMapperImpl(),
            new EmisorPlanesMapperImpl(), new FacturaDePlanMapper());
    }

    private SuscripcionResponse contratar(String plan, String establecimiento) {
        return esperar(service.crear(new CrearSuscripcionRequest(RUC, establecimiento, plan, "Cliente", null, null), USUARIO));
    }

    private SuscripcionResponse contratar() {
        return contratar("PYME", null);
    }

    private SuscripcionResponse pagar(UUID id, String valor, String retenido, String formaPago, LocalDate fecha) {
        return esperar(service.registrarPago(id, new RegistrarPagoSuscripcionRequest(formaPago, new BigDecimal(valor),
            retenido == null ? null : new BigDecimal(retenido), null, fecha), USUARIO));
    }

    private SuscripcionResponse pagar(UUID id, String valor) {
        return pagar(id, valor, null, TRANSFERENCIA, null);
    }

    private static void assertError(CodigoError esperado, Executable accion) {
        assertEquals(esperado, assertThrows(ApiException.class, accion).getError());
    }

    @Test
    void testDeberiaDejarPendienteDePagoUnaSuscripcionConPrecio() {
        SuscripcionResponse creada = contratar();

        assertEquals(EstadoSuscripcion.PENDIENTE_PAGO, creada.estado());
        assertEquals(new BigDecimal("11.50"), creada.total());
        assertEquals(new BigDecimal("11.50"), creada.saldo());
        assertNull(creada.vigenteDesde());
        assertTrue(facturas.isEmpty());
    }

    @Test
    void testDeberiaActivarDeInmediatoUnPlanDeCortesiaSinFacturar() {
        SuscripcionResponse creada = contratar("CORTESIA", null);

        assertEquals(EstadoSuscripcion.ACTIVA, creada.estado());
        assertEquals(HOY, creada.vigenteDesde());
        assertNull(creada.facturaId());
        assertTrue(facturas.isEmpty());
    }

    @Test
    void testDeberiaRechazarUnPlanInexistenteODadoDeBaja() {
        assertError(CodigoError.PLAN_NO_ENCONTRADO, () -> contratar("NO_EXISTE", null));
        assertError(CodigoError.PLAN_NO_ENCONTRADO, () -> contratar("BAJA", null));
        assertTrue(suscripciones.guardadas.isEmpty());
    }

    @Test
    void testDeberiaRechazarUnPlanCuyaTarifaDeIvaNoEstaVigente() {
        assertError(CodigoError.PLAN_IVA_NO_VIGENTE, () -> contratar("SIN_IVA", null));
        assertTrue(suscripciones.guardadas.isEmpty());
    }

    @Test
    void testDeberiaFacturarSoloCuandoLosPagosCubrenElTotal() {
        UUID id = contratar().id();

        SuscripcionResponse parcial = pagar(id, "5.00");
        assertEquals(EstadoSuscripcion.PENDIENTE_PAGO, parcial.estado());
        assertEquals(new BigDecimal("6.50"), parcial.saldo());
        assertTrue(facturas.isEmpty());

        SuscripcionResponse pagada = pagar(id, "6.00", "0.50", TRANSFERENCIA, HOY);

        assertEquals(EstadoSuscripcion.ACTIVA, pagada.estado());
        assertEquals(HOY, pagada.vigenteDesde());
        assertEquals(PeriodicidadPlan.MENSUAL.calcularFin(HOY), pagada.vigenteHasta());
        assertNotNull(pagada.facturaId());
        assertEquals(List.of("plan-" + id), clavesDeFactura);
    }

    @Test
    void testDeberiaFacturarElPlanALaEmpresaQueLoContratoDesdeElEmisor() {
        pagar(contratar().id(), "11.50");

        CrearFacturaRequest factura = facturas.get(0);
        assertEquals(RUC_PLATAFORMA, factura.getEmpresa().getRuc());
        assertEquals(RUC, factura.getCompradorIdentificacion());
        assertEquals("Cliente", factura.getCompradorRazonSocial());
        assertEquals("PYME", factura.getDetalles().get(0).getCodigoPrincipal());
        assertEquals("Plan PYME: plan mensual de comprobantes electrónicos", factura.getDetalles().get(0).getDescripcion());
        assertEquals(new BigDecimal("10.00"), factura.getDetalles().get(0).getPrecioUnitario());
        assertEquals(new BigDecimal("11.50"), factura.getPagos().get(0).getTotal());
        assertEquals(TRANSFERENCIA, factura.getPagos().get(0).getFormaPago());
    }

    @Test
    void testDeberiaRechazarUnPagoEnCeroOMayorQueElSaldo() {
        UUID id = contratar().id();

        assertError(CodigoError.PAGO_SUSCRIPCION_FUERA_DE_SALDO, () -> pagar(id, "0.00"));
        assertError(CodigoError.PAGO_SUSCRIPCION_FUERA_DE_SALDO, () -> pagar(id, "11.51"));
        assertTrue(suscripciones.pagos.isEmpty());
    }

    @Test
    void testDeberiaRechazarUnaFormaDePagoQueNoEstaVigente() {
        UUID id = contratar().id();

        assertError(CodigoError.PAGO_FORMA_NO_VIGENTE, () -> pagar(id, "5.00", null, "99", null));
        assertTrue(suscripciones.pagos.isEmpty());
    }

    @Test
    void testDeberiaRechazarUnPagoConFechaPosteriorAHoy() {
        UUID id = contratar().id();

        assertError(CodigoError.PAGO_SUSCRIPCION_FECHA_FUTURA,
            () -> pagar(id, "5.00", null, TRANSFERENCIA, HOY.plusDays(1)));
        assertTrue(suscripciones.pagos.isEmpty());
    }

    @Test
    void testDeberiaExigirLaEmpresaEmisoraAlCompletarElPago() {
        emisor = null;
        UUID id = contratar().id();

        assertError(CodigoError.EMISOR_PLANES_SIN_CONFIGURAR, () -> pagar(id, "11.50"));
        assertTrue(facturas.isEmpty());
    }

    @Test
    void testDeberiaNoAdmitirPagosEnUnaSuscripcionActivaNiAnulada() {
        UUID activa = contratar("CORTESIA", null).id();
        UUID anulada = contratar().id();
        esperar(service.anular(anulada));

        assertError(CodigoError.SUSCRIPCION_NO_ADMITE_PAGO, () -> pagar(activa, "1.00"));
        assertError(CodigoError.SUSCRIPCION_NO_ADMITE_PAGO, () -> pagar(anulada, "1.00"));
    }

    @Test
    void testDeberiaAnularUnaSolaVez() {
        UUID id = contratar().id();

        assertEquals(EstadoSuscripcion.ANULADA, esperar(service.anular(id)).estado());

        assertError(CodigoError.SUSCRIPCION_YA_ANULADA, () -> esperar(service.anular(id)));
    }

    @Test
    void testDeberiaRechazarUnaSuscripcionInexistente() {
        UUID id = UUID.randomUUID();

        assertError(CodigoError.SUSCRIPCION_NO_ENCONTRADA, () -> pagar(id, "1.00"));
        assertError(CodigoError.SUSCRIPCION_NO_ENCONTRADA, () -> esperar(service.anular(id)));
        assertError(CodigoError.SUSCRIPCION_NO_ENCONTRADA, () -> esperar(service.listarPagos(id)));
    }

    @Test
    void testDeberiaListarSoloLosPagosDeEsaSuscripcion() {
        UUID una = contratar().id();
        UUID otra = contratar().id();
        pagar(una, "1.00");
        pagar(otra, "2.00");

        assertEquals(List.of(new BigDecimal("2.00")),
            esperar(service.listarPagos(otra)).stream().map(pago -> pago.valor()).toList());
    }

    @Test
    void testDeberiaEmpezarLaRenovacionCuandoTerminaLaQueTieneCupo() {
        SuscripcionResponse actual = contratar("CORTESIA", null);

        SuscripcionResponse renovacion = contratar("CORTESIA", null);

        assertEquals(actual.vigenteHasta().plusDays(1), renovacion.vigenteDesde());
    }

    @Test
    void testDeberiaEmpezarHoyLaRenovacionSiNoQuedaCupo() {
        contratar("CORTESIA", null);
        suscripciones.guardadas.get(0).setConsumidos(5);

        assertEquals(HOY, contratar("CORTESIA", null).vigenteDesde());
    }

    @Test
    void testDeberiaEmpezarHoyElPrimerPlanDeOtroEstablecimiento() {
        contratar("CORTESIA", "001");

        assertEquals(HOY, contratar("CORTESIA", "002").vigenteDesde());
    }

    @Test
    void testDeberiaContratarParaTodaLaEmpresaCuandoNoSeIndicaEstablecimiento() {
        assertNull(contratar().establecimiento());
        assertEquals("002", contratar("PYME", "002").establecimiento());
    }

    @Test
    void testDeberiaRechazarUnEstablecimientoInexistenteODadoDeBaja() {
        assertError(CodigoError.ESTABLECIMIENTO_NO_REGISTRADO, () -> contratar("PYME", "009"));
        assertError(CodigoError.ESTABLECIMIENTO_NO_REGISTRADO, () -> contratar("PYME", "003"));
        assertTrue(suscripciones.guardadas.isEmpty());
    }

    @Test
    void testDeberiaListarSoloLosEstablecimientosActivosDeLaEmpresa() {
        assertEquals(List.of("001", "002"), esperar(service.listarEstablecimientos(RUC)));
        assertTrue(esperar(service.listarEstablecimientos(RUC_PLATAFORMA)).isEmpty());
    }

    @Test
    void testDeberiaMostrarAUnEstablecimientoSoloLoSuyoYLoGeneral() {
        contratar("CORTESIA", null);
        contratar("CORTESIA", "001");
        contratar("CORTESIA", "002");

        assertEquals(3, esperar(service.listarVigentes(RUC, null)).size());
        assertEquals(2, esperar(service.listarVigentes(RUC, "002")).size());
    }

    @Test
    void testDeberiaListarPorEmpresaYEstado() {
        contratar();
        contratar("CORTESIA", null);

        assertEquals(1, esperar(service.listar(new FiltroSuscripciones(RUC, EstadoSuscripcion.ACTIVA), 0, 10)).getTotal());
        assertEquals(0, esperar(service.listar(new FiltroSuscripciones("1799999999001", null), 0, 10)).getTotal());
    }

    @Test
    void testDeberiaGuardarYDevolverLaEmpresaQueFactura() {
        emisor = null;
        assertError(CodigoError.EMISOR_PLANES_NO_REGISTRADO, () -> esperar(service.obtenerEmisor()));

        EmpresaRequest empresa = new EmisorPlanesMapperImpl().toEmpresaRequest(crearEmisor());
        esperar(service.guardarEmisor(empresa, USUARIO));

        assertEquals(RUC_PLATAFORMA, esperar(service.obtenerEmisor()).getRuc());
        assertEquals(USUARIO, emisor.actualizadoPor());
    }
}
