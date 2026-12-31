package com.facturacion.comprobantes.application.service;

import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.comprobantes.application.dto.CrearFacturaRequest;
import com.facturacion.comprobantes.application.dto.ResultadoEmision;

/** Lo único que la venta de un plan necesita de la emisión: facturarlo al comprador. */
public interface FacturadorPlanes {

    Uni<ResultadoEmision> facturar(CrearFacturaRequest factura, String claveIdempotencia, UUID emitidoPor);
}
