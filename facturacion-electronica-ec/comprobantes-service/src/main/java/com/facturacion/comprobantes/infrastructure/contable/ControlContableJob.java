package com.facturacion.comprobantes.infrastructure.contable;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.scheduler.Scheduled;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.service.ControlContableService;

/**
 * Cada día, poco después de medianoche de Ecuador, publica los totales de control del día anterior (ver
 * {@link ControlContableService}). Una ejecución a la vez; la hora y la zona vienen de la configuración.
 */
@ApplicationScoped
public class ControlContableJob {

    private final ControlContableService control;

    @Inject
    public ControlContableJob(ControlContableService control) {
        this.control = control;
    }

    @Scheduled(cron = "${comprobantes.contable.control.cron}", timeZone = "${comprobantes.contable.control.zona}",
        concurrentExecution = Scheduled.ConcurrentExecution.SKIP)
    public Uni<Void> publicarTotalesDeAyer() {
        return control.publicarControl(FechasSri.obtenerHoy().minusDays(1)).replaceWithVoid();
    }
}
