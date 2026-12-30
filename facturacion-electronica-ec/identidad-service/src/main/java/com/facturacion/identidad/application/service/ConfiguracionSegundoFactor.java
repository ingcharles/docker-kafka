package com.facturacion.identidad.application.service;

import java.time.Duration;

import io.smallrye.config.ConfigMapping;

/** Parámetros del segundo factor ({@code identidad.segundo-factor.*}); qué roles lo exigen se define en la base. */
@ConfigMapping(prefix = "identidad.segundo-factor")
public interface ConfiguracionSegundoFactor {

    boolean habilitado();

    /** Nombre con el que la cuenta aparece en la aplicación de autenticación. */
    String emisor();

    /** Cuánto hay para escribir el código después de la contraseña. */
    Duration vigenciaDesafio();

    /** Pasos de 30 s de desfase de reloj que se admiten hacia cada lado. */
    int tolerancia();

    int codigosRecuperacion();
}
