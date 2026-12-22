package com.facturacion.commons.security;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Módulo cuyo permiso {@code <modulo>:read} exige una consulta (un {@code GET}). Con un token web, que trae los permisos
 * efectivos del usuario, {@link ApiKeyAuthFilter} lo comprueba; una api-key no trae permisos y sigue con las reglas de su
 * rol. Solo se usa donde la consulta tiene su propio permiso (los reportes): las demás lecturas no se restringen porque la
 * emisión consulta datos de otros módulos.
 */
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface PermisoDeLectura {

    /** Código del módulo, sin la acción. */
    String value();
}
