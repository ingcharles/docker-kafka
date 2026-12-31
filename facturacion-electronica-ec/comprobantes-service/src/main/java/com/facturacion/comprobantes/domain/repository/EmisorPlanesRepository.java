package com.facturacion.comprobantes.domain.repository;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.domain.model.vo.EmisorPlanes;

public interface EmisorPlanesRepository {

    /** La empresa que factura los planes, o {@code null} si no se ha configurado. */
    Uni<EmisorPlanes> find();

    /** Reemplaza la que hubiera. */
    Uni<EmisorPlanes> guardar(EmisorPlanes emisor);
}
