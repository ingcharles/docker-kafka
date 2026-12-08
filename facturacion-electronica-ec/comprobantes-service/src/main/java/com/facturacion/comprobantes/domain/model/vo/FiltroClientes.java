package com.facturacion.comprobantes.domain.model.vo;

/**
 * Filtros opcionales del listado de clientes; {@code empresaRuc} es siempre el de la api-key. {@code texto} busca en
 * razón social, identificación y correo.
 */
public record FiltroClientes(String empresaRuc, String tipoIdentificacion, Boolean activo, String texto) {
}
