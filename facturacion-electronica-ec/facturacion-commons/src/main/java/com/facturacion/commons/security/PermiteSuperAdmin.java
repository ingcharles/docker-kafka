package com.facturacion.commons.security;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Marca un endpoint de lectura de datos globales de la plataforma (no de una empresa) que, además de una api-key, acepta
 * el token de super admin de identidad-service, que no lleva ruc ni rol. Hoy solo lo usa la lectura de los catálogos del
 * SRI: son transversales a todas las empresas y quien los administra los consulta sin tener una empresa activa.
 */
@Documented
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface PermiteSuperAdmin {
}
