package com.facturacion.comprobantes.application.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;
import com.facturacion.comprobantes.domain.repository.SuscripcionRepository;

/** Doble en memoria: los listados devuelven todo lo guardado, en el orden en que se agregó. */
class SuscripcionesEnMemoria implements SuscripcionRepository {

    final List<Suscripcion> guardadas = new ArrayList<>();
    final List<PagoSuscripcion> pagos = new ArrayList<>();
    final Map<UUID, UUID> consumos = new HashMap<>();

    @Override
    public Uni<Suscripcion> persist(Suscripcion suscripcion) {
        guardadas.add(suscripcion);
        return Uni.createFrom().item(suscripcion);
    }

    @Override
    public Uni<Suscripcion> update(Suscripcion suscripcion) {
        return Uni.createFrom().item(suscripcion);
    }

    @Override
    public Uni<Suscripcion> findById(UUID id) {
        return Uni.createFrom().item(buscar(id));
    }

    @Override
    public Uni<Suscripcion> findParaModificar(UUID id) {
        return findById(id);
    }

    @Override
    public Uni<ResultadoPagina<Suscripcion>> findPaged(FiltroSuscripciones filtro, int page, int limit) {
        return Uni.createFrom().item(new ResultadoPagina<>(guardadas, guardadas.size()));
    }

    @Override
    public Uni<List<Suscripcion>> findVigentes(String ruc, LocalDate hoy) {
        return Uni.createFrom().item(guardadas.stream()
            .filter(suscripcion -> suscripcion.getVigenteHasta() != null && !suscripcion.getVigenteHasta().isBefore(hoy))
            .toList());
    }

    @Override
    public Uni<List<Suscripcion>> findConCupo(String ruc, String establecimiento, LocalDate hoy) {
        return Uni.createFrom().item(guardadas.stream().filter(Suscripcion::tieneCupo)
            .sorted(Comparator.comparing(suscripcion -> suscripcion.getVigenteDesde() != null
                && suscripcion.getVigenteDesde().isAfter(hoy)))
            .toList());
    }

    @Override
    public Uni<Integer> sumarConsumo(UUID id) {
        Suscripcion suscripcion = buscar(id);
        if (!suscripcion.tieneCupo()) {
            return Uni.createFrom().item(0);
        }
        suscripcion.setConsumidos(suscripcion.getConsumidos() + 1);
        return Uni.createFrom().item(1);
    }

    @Override
    public Uni<Integer> restarConsumo(UUID id) {
        Suscripcion suscripcion = buscar(id);
        suscripcion.setConsumidos(suscripcion.getConsumidos() - 1);
        return Uni.createFrom().item(1);
    }

    @Override
    public Uni<Integer> reprogramar(Suscripcion suscripcion) {
        return Uni.createFrom().item(1);
    }

    @Override
    public Uni<PagoSuscripcion> persistPago(PagoSuscripcion pago) {
        pagos.add(pago);
        return Uni.createFrom().item(pago);
    }

    @Override
    public Uni<List<PagoSuscripcion>> findPagos(UUID suscripcionId) {
        return Uni.createFrom().item(pagos);
    }

    @Override
    public Uni<Void> registrarConsumo(UUID suscripcionId, UUID comprobanteId, Instant ahora) {
        consumos.put(comprobanteId, suscripcionId);
        return Uni.createFrom().voidItem();
    }

    @Override
    public Uni<UUID> devolverConsumo(UUID comprobanteId, Instant ahora) {
        return Uni.createFrom().item(consumos.remove(comprobanteId));
    }

    private Suscripcion buscar(UUID id) {
        return guardadas.stream().filter(suscripcion -> suscripcion.getId().equals(id)).findFirst().orElse(null);
    }
}
