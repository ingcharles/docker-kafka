package com.facturacion.identidad.application.dto;

import com.facturacion.identidad.domain.model.enums.EfectoPermiso;

/** Una excepción sobre el rol de una persona en una empresa: agrega (CONCEDER) o quita (DENEGAR) un permiso. */
public record ExcepcionPermisoResponse(String permiso, String descripcion, EfectoPermiso efecto) {
}
