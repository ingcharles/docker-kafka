package com.facturacion.inventario.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.inventario.domain.model.entity.IngresoStock;

public interface IngresoStockRepository {

    Uni<IngresoStock> persist(IngresoStock ingreso);

    /** Lo devuelto (y sin reversar) de una factura. */
    Uni<List<IngresoStock>> findAplicadosByOrigen(UUID comprobanteOrigenId);

    /** Lo que ingresó un comprobante y sigue aplicado. */
    Uni<List<IngresoStock>> findAplicadosByComprobante(UUID comprobanteId);

    Uni<Integer> marcarReversado(UUID id);
}
