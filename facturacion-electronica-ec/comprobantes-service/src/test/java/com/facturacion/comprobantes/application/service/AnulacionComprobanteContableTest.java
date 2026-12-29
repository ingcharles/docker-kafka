package com.facturacion.comprobantes.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletionException;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.comprobantes.application.dto.AnularComprobanteRequest;
import com.facturacion.comprobantes.application.mapper.ComprobanteResponseMapper;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.domain.repository.CatalogoRepository;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.AmbienteSri;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;
import com.facturacion.comprobantes.domain.port.EventoSaliente;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;

/** Al anular un comprobante autorizado se deja el evento fiscal para contabilidad en la misma transacción. */
class AnulacionComprobanteContableTest {

    private static final String RUC = "1790012345001";

    private final List<EventoSaliente> publicados = new ArrayList<>();
    private Comprobante comprobante;

    private AnulacionComprobanteService servicio(TipoComprobante tipo, EstadoComprobante estado) {
        comprobante = new Comprobante();
        comprobante.setId(UUID.randomUUID());
        comprobante.setTipoComprobante(tipo);
        comprobante.setEmpresaRuc(RUC);
        comprobante.setAmbiente(AmbienteSri.PRODUCCION);
        comprobante.setEstado(estado);
        comprobante.setFechaEmision(Instant.parse("2026-12-05T15:00:00Z"));
        ComprobanteRepository repositorio = (ComprobanteRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ComprobanteRepository.class}, (proxy, metodo, argumentos) -> switch (metodo.getName()) {
                case "findById" -> Uni.createFrom().item(comprobante);
                case "update" -> Uni.createFrom().item((Comprobante) argumentos[0]);
                default -> throw new UnsupportedOperationException(metodo.getName());
            });
        CatalogoRepository catalogos = (CatalogoRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {CatalogoRepository.class}, (proxy, metodo, argumentos) -> {
                CatalogoDef definicion = (CatalogoDef) argumentos[0];
                List<Map<String, Object>> filas = Catalogo.TIPO_COMPROBANTE.equals(definicion.catalogo())
                    ? List.of(Map.of("clave", tipo.name(), "requiere_aceptacion_anulacion", false))
                    : List.of();
                return Uni.createFrom().item(new ResultadoPagina<>(filas, filas.size()));
            });
        ComprobanteResponseMapper mapper = (ComprobanteResponseMapper) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ComprobanteResponseMapper.class}, (proxy, metodo, argumentos) -> null);
        return new AnulacionComprobanteService(repositorio, mapper, evento -> {
            publicados.add(evento);
            return Uni.createFrom().voidItem();
        }, new EventosContables(new ObjectMapper().findAndRegisterModules()),
            new EventosComprobante(new ObjectMapper().findAndRegisterModules()),
            new ConsultaReglaAnulacion(catalogos), condicion -> null);
    }

    private void anular(AnulacionComprobanteService servicio) {
        servicio.anular(comprobante.getId(), RUC, new AnularComprobanteRequest("Error del comprador", null, null))
            .await().atMost(Duration.ofSeconds(5));
    }

    @Test
    void testDeberiaPublicarElEventoDeAnulacionConElMotivoAlAnularUnComprobanteAutorizado() {
        AnulacionComprobanteService servicio = servicio(TipoComprobante.FACTURA, EstadoComprobante.AUTORIZADO);

        anular(servicio);

        assertEquals(EstadoComprobante.ANULADO, comprobante.getEstado());
        assertEquals(2, publicados.size());
        assertEquals(ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO, publicados.get(0).eventType());
        assertEquals(ConstantesMensajeria.COMPROBANTE_CONTABLE_EVENTS_TOPIC, publicados.get(0).topic());
        assertEquals(comprobante.getId(), publicados.get(0).aggregateId());
        assertEquals(ConstantesMensajeria.COMPROBANTE_EVENTS_TOPIC, publicados.get(1).topic());
    }

    @Test
    void testDeberiaNoPublicarNadaSiElComprobanteNoSePuedeAnular() {
        AnulacionComprobanteService servicio = servicio(TipoComprobante.FACTURA, EstadoComprobante.NO_AUTORIZADO);

        assertThrows(CompletionException.class, () -> servicio
            .anular(comprobante.getId(), RUC, new AnularComprobanteRequest("Motivo", null, null)).subscribeAsCompletionStage().join());

        assertEquals(0, publicados.size());
    }

    @Test
    void testDeberiaNoPublicarEventoContableAlAnularUnaGuiaDeRemision() {
        AnulacionComprobanteService servicio = servicio(TipoComprobante.GUIA_REMISION, EstadoComprobante.AUTORIZADO);

        anular(servicio);

        assertEquals(EstadoComprobante.ANULADO, comprobante.getEstado());
        assertEquals(0, publicados.size());
    }
}
