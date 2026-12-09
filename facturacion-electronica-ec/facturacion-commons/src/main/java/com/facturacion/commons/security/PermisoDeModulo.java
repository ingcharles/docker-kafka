package com.facturacion.commons.security;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Módulo del menú al que pertenece un recurso REST (el mismo código de la tabla {@code modulo} de identidad, p. ej.
 * {@code inventario}). Con un token web, que trae los permisos efectivos de la persona, {@link ApiKeyAuthFilter} exige
 * {@code <modulo>:write} en {@code POST}, {@code PUT}, {@code PATCH} y {@code DELETE}. Una api-key no trae permisos y
 * sigue con las reglas de su rol. En el método reemplaza a la de la clase.
 */
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target({ElementType.TYPE, ElementType.METHOD})
public @interface PermisoDeModulo {

    /** Código del módulo, sin la acción. */
    String value();
}
