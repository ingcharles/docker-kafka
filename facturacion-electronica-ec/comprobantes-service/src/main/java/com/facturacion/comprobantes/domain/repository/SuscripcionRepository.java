package com.facturacion.comprobantes.domain.repository;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.model.vo.FiltroSuscripciones;
import com.facturacion.comprobantes.domain.model.vo.PagoSuscripcion;

public interface SuscripcionRepository {

    Uni<Suscripcion> persist(Suscripcion suscripcion);

    Uni<Suscripcion> update(Suscripcion suscripcion);

    Uni<Suscripcion> findById(UUID id);

    /** Bloquea la fila hasta el fin de la transacción: dos pagos a la vez no la activan dos veces. */
    Uni<Suscripcion> findParaModificar(UUID id);

    Uni<ResultadoPagina<Suscripcion>> findPaged(FiltroSuscripciones filtro, int page, int limit);

    /** Las activas de la empresa que no han vencido, incluidas las que aún no empiezan. */
    Uni<List<Suscripcion>> findVigentes(String ruc, LocalDate hoy);

    /**
     * Las que pueden cubrir una emisión hoy desde ese establecimiento, en el orden en que se gastan: primero las del
     * establecimiento y, entre iguales, la que vence antes.
     */
    Uni<List<Suscripcion>> findConCupo(String ruc, String establecimiento, LocalDate hoy);

    /** 1 si descontó; 0 si ya no quedaba cupo (otra emisión se lo llevó). */
    Uni<Integer> sumarConsumo(UUID id);

    Uni<Integer> restarConsumo(UUID id);

    /** Guarda solo las fechas de vigencia: el contador de consumidos no se toca. */
    Uni<Integer> reprogramar(Suscripcion suscripcion);

    Uni<PagoSuscripcion> persistPago(PagoSuscripcion pago);

    Uni<List<PagoSuscripcion>> findPagos(UUID suscripcionId);

    Uni<Void> registrarConsumo(UUID suscripcionId, UUID comprobanteId, Instant ahora);

    /** Marca devuelto el consumo de ese comprobante y da su suscripción; {@code null} si no consumió o ya se devolvió. */
    Uni<UUID> devolverConsumo(UUID comprobanteId, Instant ahora);
}
