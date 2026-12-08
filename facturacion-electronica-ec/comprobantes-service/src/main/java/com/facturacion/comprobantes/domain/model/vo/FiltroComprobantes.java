package com.facturacion.comprobantes.domain.model.vo;

import java.time.Instant;

import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.model.enums.TipoComprobante;

/**
 * Filtros opcionales del listado de comprobantes (un valor vacío no filtra). {@code empresaRuc} es siempre el de la
 * api-key. {@code desde} se incluye y {@code hasta} se excluye (el inicio del día siguiente al pedido).
 *
 * @param numero                  parte del número {@code 001-001-000000123}
 * @param identificacionComprador empieza con ese texto
 * @param texto                   razón social del comprador, clave de acceso o número de autorización
 */
public record FiltroComprobantes(String empresaRuc, EstadoComprobante estado, TipoComprobante tipo, Instant desde,
        Instant hasta, String numero, String identificacionComprador, String texto, String establecimiento,
        String puntoEmision) {
}
