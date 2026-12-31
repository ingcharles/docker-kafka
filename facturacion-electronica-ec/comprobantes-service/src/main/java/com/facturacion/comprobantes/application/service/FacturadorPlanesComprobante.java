package com.facturacion.comprobantes.application.service;

import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.application.dto.CrearFacturaRequest;
import com.facturacion.comprobantes.application.dto.ResultadoEmision;

/** La factura de un plan se emite como cualquier otra. */
@ApplicationScoped
public class FacturadorPlanesComprobante implements FacturadorPlanes {

    private final ComprobanteService comprobanteService;

    @Inject
    public FacturadorPlanesComprobante(ComprobanteService comprobanteService) {
        this.comprobanteService = comprobanteService;
    }

    @Override
    public Uni<ResultadoEmision> facturar(CrearFacturaRequest factura, String claveIdempotencia, UUID emitidoPor) {
        return comprobanteService.crearFacturaDePlan(factura, claveIdempotencia, emitidoPor);
    }
}
