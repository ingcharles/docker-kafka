package com.facturacion.commons.security;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Marca un endpoint de la plataforma (no de una empresa): exige el token de super admin que emite identidad-service,
 * que no lleva ruc ni rol, y rechaza una api-key o un token web. Hoy solo lo usa la escritura de catálogos del SRI,
 * que son globales: ninguna empresa debe poder cambiarlos para las demás.
 */
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface SoloSuperAdmin {
}
