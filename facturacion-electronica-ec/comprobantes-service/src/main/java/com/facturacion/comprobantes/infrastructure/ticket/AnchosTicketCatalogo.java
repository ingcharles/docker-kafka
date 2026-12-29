package com.facturacion.comprobantes.infrastructure.ticket;

import java.util.Comparator;
import java.util.List;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.model.vo.AnchoTicket;
import com.facturacion.comprobantes.domain.port.AnchosTicket;
import com.facturacion.comprobantes.infrastructure.persistence.repository.AnchoTicketPanacheRepository;

/** Los anchos de papel salen del catálogo {@code ancho_ticket}. */
@ApplicationScoped
public class AnchosTicketCatalogo implements AnchosTicket {

    private static final String CONSULTA_ACTIVOS = "activo = true";

    private final AnchoTicketPanacheRepository repository;

    @Inject
    public AnchosTicketCatalogo(AnchoTicketPanacheRepository repository) {
        this.repository = repository;
    }

    @Override
    public Uni<List<AnchoTicket>> listarActivos() {
        return repository.list(CONSULTA_ACTIVOS).map(filas -> filas.stream()
            .map(fila -> new AnchoTicket(Integer.parseInt(fila.codigo.trim()), fila.columnas.intValue()))
            .sorted(Comparator.comparingInt(AnchoTicket::milimetros))
            .toList());
    }
}
