package com.facturacion.comprobantes.application.service;

import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.vo.CatalogosSriAFecha;

/**
 * Lo que hace falta para generar el RIDE, leído de la base antes de armar el PDF: así el PDF (CPU) se genera sin
 * conexión ni transacción abiertas. El comprobante ya lleva los datos de la autorización.
 *
 * @param comprobante comprobante con el número y la fecha de autorización ya puestos
 * @param colorRide   ajuste "empresa.color1" de la empresa; {@code null} si no tiene
 * @param logo        logo decodificado del ajuste "ride.logo"; {@code null} si no tiene o no es válido
 * @param catalogos   catálogos del SRI vigentes en la fecha de emisión
 */
public record DatosRide(Comprobante comprobante, String colorRide, byte[] logo, CatalogosSriAFecha catalogos) {
}
