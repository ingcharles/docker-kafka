package com.facturacion.comprobantes.application.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.enums.EstadoSuscripcion;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;
import com.facturacion.comprobantes.domain.repository.SuscripcionRepository;

/** Doble en memoria con el contrato del repositorio real: mismos filtros por empresa, estado, vigencia y establecimiento, y mismo orden. */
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
        List<Suscripcion> encontradas = guardadas.stream()
            .filter(suscripcion -> filtro.ruc() == null || filtro.ruc().equals(suscripcion.getRuc()))
            .filter(suscripcion -> filtro.estado() == null || filtro.estado().equals(suscripcion.getEstado()))
            .toList();
        return Uni.createFrom().item(new ResultadoPagina<>(encontradas.stream().skip((long) page * limit).limit(limit).toList(),
            encontradas.size()));
    }

    @Override
    public Uni<List<Suscripcion>> findVigentes(String ruc, LocalDate hoy) {
        return Uni.createFrom().item(filtrarVigentes(ruc, hoy).sorted(Comparator.comparing(Suscripcion::getVigenteHasta)).toList());
    }

    @Override
    public Uni<List<Suscripcion>> findConCupo(String ruc, String establecimiento, LocalDate hoy) {
        Comparator<Suscripcion> porEmpezar = Comparator.comparing(suscripcion -> suscripcion.getVigenteDesde().isAfter(hoy));
        return Uni.createFrom().item(filtrarVigentes(ruc, hoy)
            .filter(suscripcion -> suscripcion.getEstablecimiento() == null || suscripcion.getEstablecimiento().equals(establecimiento))
            .filter(Suscripcion::tieneCupo)
            .sorted(porEmpezar.thenComparing(suscripcion -> suscripcion.getEstablecimiento() == null)
                .thenComparing(Suscripcion::getVigenteHasta))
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
        return Uni.createFrom().item(pagos.stream().filter(pago -> pago.suscripcionId().equals(suscripcionId)).toList());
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

    private Stream<Suscripcion> filtrarVigentes(String ruc, LocalDate hoy) {
        return guardadas.stream()
            .filter(suscripcion -> ruc.equals(suscripcion.getRuc()) && EstadoSuscripcion.ACTIVA.equals(suscripcion.getEstado()))
            .filter(suscripcion -> !suscripcion.getVigenteHasta().isBefore(hoy));
    }

    private Suscripcion buscar(UUID id) {
        return guardadas.stream().filter(suscripcion -> suscripcion.getId().equals(id)).findFirst().orElse(null);
    }
}
