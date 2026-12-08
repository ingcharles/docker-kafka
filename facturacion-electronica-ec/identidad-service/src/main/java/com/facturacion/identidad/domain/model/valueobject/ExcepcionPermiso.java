package com.facturacion.identidad.domain.model.valueobject;

import com.facturacion.identidad.domain.model.enums.EfectoPermiso;

/** Una excepción sobre el rol de una persona en una empresa. */
public record ExcepcionPermiso(String permiso, String descripcion, EfectoPermiso efecto) {
}
