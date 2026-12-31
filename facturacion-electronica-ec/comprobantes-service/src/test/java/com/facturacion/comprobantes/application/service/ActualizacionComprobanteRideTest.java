package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.comprobantes.application.event.ActualizarComprobanteCommand;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.domain.port.GeneradorRide;
import com.facturacion.comprobantes.domain.repository.CatalogoSriRepository;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.domain.repository.ConfiguracionEmpresaLocalRepository;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

/**
 * El RIDE se lee, se genera y se guarda en tres pasos separados: el PDF no retiene ninguna conexión ni transacción, y la
 * transacción final solo adjunta el resultado (o lo genera si el estado cambió entre la lectura y ella).
 */
class ActualizacionComprobanteRideTest {

    private static final byte[] PDF = {1, 2, 3};

    private final UUID id = UUID.randomUUID();
    private final List<String> operacionesDelRepositorio = new ArrayList<>();
    private final AtomicInteger veces = new AtomicInteger();
    private final List<EventoSaliente> publicados = new ArrayList<>();
    private Comprobante comprobante;

    private ActualizacionComprobanteService servicio(EstadoComprobante estadoInicial) {
        comprobante = new Comprobante();
        comprobante.setId(id);
        comprobante.setEstado(estadoInicial);
        comprobante.setFechaEmision(Instant.now());
        comprobante.setTipoComprobante(TipoComprobante.FACTURA);
        comprobante.setAmbiente(AmbienteSri.PRUEBAS);
        ComprobanteRepository comprobantes = (ComprobanteRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {ComprobanteRepository.class}, (proxy, metodo, argumentos) -> {
                operacionesDelRepositorio.add(metodo.getName());
                return switch (metodo.getName()) {
                    case "findById" -> Uni.createFrom().item(comprobante);
                    case "update" -> Uni.createFrom().item((Comprobante) argumentos[0]);
                    default -> throw new UnsupportedOperationException(metodo.getName());
                };
            });
        ConfiguracionEmpresaLocalRepository configuracion = (ConfiguracionEmpresaLocalRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {ConfiguracionEmpresaLocalRepository.class},
            (proxy, metodo, argumentos) -> Uni.createFrom().nullItem());
        CatalogoSriRepository catalogos = (CatalogoSriRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {CatalogoSriRepository.class},
            (proxy, metodo, argumentos) -> Uni.createFrom().nullItem());
        GeneradorRide generador = (comprobanteDelRide, color, logo, catalogosDelRide) -> {
            veces.incrementAndGet();
            return PDF;
        };
        EventosContables eventosContables = new EventosContables(new ObjectMapper().findAndRegisterModules());
        return new ActualizacionComprobanteService(comprobantes, configuracion, catalogos, generador, evento -> {
            publicados.add(evento);
            return Uni.createFrom().voidItem();
        }, null, eventosContables, null);
    }

    private ActualizarComprobanteCommand comando(String tipo) {
        return new ActualizarComprobanteCommand(UUID.randomUUID(), id, tipo, null, "<autorizado/>", "123456789", Instant.now(),
            null, Instant.now());
    }

    private static <T> T esperar(Uni<T> uni) {
        return uni.await().atMost(Duration.ofSeconds(5));
    }

    @Test
    void testDeberiaLeerLosDatosDelRideConLaAutorizacionPuestaYSinGuardarNada() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.FIRMADO);

        DatosRide datos = esperar(servicio.leerDatosDelRide(comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO)));

        assertNotNull(datos);
        assertEquals("123456789", datos.comprobante().getNumeroAutorizacion());
        assertEquals(List.of("findById"), operacionesDelRepositorio);
        assertEquals(0, veces.get());
    }

    @Test
    void testDeberiaGenerarElPdfSoloAPartirDeLosDatosLeidos() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.FIRMADO);
        DatosRide datos = esperar(servicio.leerDatosDelRide(comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO)));
        operacionesDelRepositorio.clear();

        byte[] ride = esperar(servicio.generarRide(datos));

        assertArrayEquals(PDF, ride);
        assertEquals(List.of(), operacionesDelRepositorio);
    }

    @Test
    void testDeberiaNoLeerNadaSiElComandoNoEsDeAutorizacion() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.BORRADOR);

        DatosRide datos = esperar(servicio.leerDatosDelRide(comando(ConstantesMensajeria.COMANDO_MARCAR_FIRMADO)));

        assertNull(datos);
        assertEquals(List.of(), operacionesDelRepositorio);
        assertNull(esperar(servicio.generarRide(datos)));
        assertEquals(0, veces.get());
    }

    @Test
    void testDeberiaNoPrepararRideSiElComprobanteSaltaPasosOYaEstabaAutorizado() {
        assertNull(esperar(servicio(EstadoComprobante.BORRADOR)
            .leerDatosDelRide(comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO))));
        assertNull(esperar(servicio(EstadoComprobante.AUTORIZADO)
            .leerDatosDelRide(comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO))));
    }

    @Test
    void testDeberiaAdjuntarElRideYaGeneradoSinVolverAGenerarlo() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.FIRMADO);

        ResultadoComando resultado = esperar(servicio.aplicarComando(
            comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO), PDF));

        assertEquals(ResultadoComando.APLICADO, resultado);
        assertEquals(EstadoComprobante.AUTORIZADO, comprobante.getEstado());
        assertArrayEquals(PDF, comprobante.getRidePdf());
        assertEquals(0, veces.get());
    }

    @Test
    void testDeberiaGenerarElRideAlAplicarSiNoLlegoPreparado() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.FIRMADO);

        ResultadoComando resultado = esperar(servicio.aplicarComando(
            comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO)));

        assertEquals(ResultadoComando.APLICADO, resultado);
        assertArrayEquals(PDF, comprobante.getRidePdf());
        assertEquals(1, veces.get());
    }

    @Test
    void testDeberiaPublicarElEventoContableAlAutorizarAunqueElReceptorNoTengaCorreo() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.FIRMADO);

        esperar(servicio.aplicarComando(comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO), PDF));

        assertEquals(1, publicados.size());
        assertEquals(ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CONTABILIZABLE, publicados.get(0).eventType());
        assertEquals(ConstantesMensajeria.COMPROBANTE_CONTABLE_EVENTS_TOPIC, publicados.get(0).topic());
        assertEquals(id, publicados.get(0).aggregateId());
    }

    @Test
    void testDeberiaNoPublicarEventoContableParaUnaGuiaDeRemision() {
        ActualizacionComprobanteService servicio = servicio(EstadoComprobante.FIRMADO);
        comprobante.setTipoComprobante(TipoComprobante.GUIA_REMISION);

        esperar(servicio.aplicarComando(comando(ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO), PDF));

        assertEquals(0, publicados.size());
    }
}
