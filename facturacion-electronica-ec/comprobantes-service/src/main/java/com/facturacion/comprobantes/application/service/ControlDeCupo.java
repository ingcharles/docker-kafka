package com.facturacion.comprobantes.application.service;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Iterator;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.model.entity.Suscripcion;
import com.facturacion.comprobantes.domain.repository.EmisorPlanesRepository;
import com.facturacion.comprobantes.domain.repository.SuscripcionRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Descuenta un comprobante del plan de la empresa al emitirlo y lo devuelve si nunca llega a autorizarse. Sus métodos
 * corren dentro de la transacción de quien los llama: sin cupo, la emisión entera se deshace (también el secuencial).
 */
@ApplicationScoped
public class ControlDeCupo {

    private final SuscripcionRepository suscripciones;
    private final EmisorPlanesRepository emisores;
    private final boolean habilitado;

    @Inject
    public ControlDeCupo(SuscripcionRepository suscripciones, EmisorPlanesRepository emisores,
            @ConfigProperty(name = "comprobantes.planes.habilitado", defaultValue = "false") boolean habilitado) {
        this.suscripciones = suscripciones;
        this.emisores = emisores;
        this.habilitado = habilitado;
    }

    /**
     * Descuenta el comprobante de la suscripción que lo cubre. La empresa que factura los planes emite sin plan, salvo
     * donde tenga una suscripción propia sin vencer: ahí gasta cupo como cualquier otra.
     */
    public Uni<Void> consumir(String ruc, String establecimiento, UUID comprobanteId) {
        if (!habilitado) {
            return Uni.createFrom().voidItem();
        }
        LocalDate hoy = FechasSri.obtenerHoy();
        return emisores.find().chain(emisor -> emisor != null && emisor.ruc().equals(ruc)
            ? suscripciones.findVigentes(ruc, hoy).chain(propias -> propias.stream().anyMatch(propia -> propia.cubre(establecimiento))
                ? descontarDeSusPlanes(ruc, establecimiento, hoy, comprobanteId)
                : Uni.createFrom().voidItem())
            : descontarDeSusPlanes(ruc, establecimiento, hoy, comprobanteId));
    }

    private Uni<Void> descontarDeSusPlanes(String ruc, String establecimiento, LocalDate hoy, UUID comprobanteId) {
        return suscripciones.findConCupo(ruc, establecimiento, hoy)
            .chain(candidatas -> descontar(candidatas.iterator(), comprobanteId));
    }

    /** No depende del interruptor: lo que se descontó se devuelve aunque después se haya apagado. */
    public Uni<Void> devolver(UUID comprobanteId) {
        return suscripciones.devolverConsumo(comprobanteId, Instant.now())
            .chain(suscripcionId -> suscripcionId == null ? Uni.createFrom().voidItem()
                : suscripciones.restarConsumo(suscripcionId).replaceWithVoid());
    }

    private Uni<Void> descontar(Iterator<Suscripcion> candidatas, UUID comprobanteId) {
        if (!candidatas.hasNext()) {
            return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.PLAN_SIN_CUPO));
        }
        Suscripcion suscripcion = candidatas.next();
        return suscripciones.sumarConsumo(suscripcion.getId()).chain(descontados -> descontados == 1
            ? adelantarSiNoHaEmpezado(suscripcion)
                .chain(() -> suscripciones.registrarConsumo(suscripcion.getId(), comprobanteId, Instant.now()))
            : descontar(candidatas, comprobanteId));
    }

    private Uni<Void> adelantarSiNoHaEmpezado(Suscripcion suscripcion) {
        LocalDate hoy = FechasSri.obtenerHoy();
        if (suscripcion.getVigenteDesde() == null || !suscripcion.getVigenteDesde().isAfter(hoy)) {
            return Uni.createFrom().voidItem();
        }
        suscripcion.adelantar(hoy, Instant.now());
        return suscripciones.reprogramar(suscripcion).replaceWithVoid();
    }
}
