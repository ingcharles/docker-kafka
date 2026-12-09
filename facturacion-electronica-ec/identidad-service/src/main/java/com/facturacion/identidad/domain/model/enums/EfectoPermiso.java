package com.facturacion.identidad.domain.model.enums;

/** Qué hace una excepción sobre el rol de un usuario en una empresa. */
public enum EfectoPermiso {

    /** Agrega el permiso aunque el rol no lo dé. */
    CONCEDER,

    /** Quita el permiso aunque el rol lo dé. */
    DENEGAR
}
