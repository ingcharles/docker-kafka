package com.facturacion.comprobantes.domain.port;

import java.util.List;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.model.vo.AnchoTicket;

/** Puerto de salida: los anchos de papel que se pueden pedir para el ticket. */
public interface AnchosTicket {

    /** Los anchos activos, de menor a mayor. */
    Uni<List<AnchoTicket>> listarActivos();
}
