package com.facturacion.comprobantes.domain.model.vo;

import java.time.Instant;
import java.util.UUID;

/** Empresa de la plataforma que factura los planes: los mismos datos de emisor que lleva cualquier comprobante. */
public record EmisorPlanes(String ruc, String razonSocial, String nombreComercial, String direccionMatriz,
        String direccionEstablecimiento, boolean obligadoContabilidad, boolean contribuyenteEspecial,
        String numeroContribuyenteEspecial, boolean esGranContribuyente, String numeroResolucionGranContribuyente,
        String agenteRetencion, String regimenRimpe, String ambiente, String establecimiento, String puntoEmision,
        UUID actualizadoPor, Instant actualizadoEn) {
}
