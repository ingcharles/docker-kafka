package com.facturacion.identidad.domain.service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/** Contraseñas que se adivinan en los primeros intentos: las de la lista y las de un solo carácter repetido. */
public final class PoliticaContrasena {

    private static final String LISTA = "/contrasenas-comunes.txt";
    private static final Set<String> COMUNES = leerLista();

    private PoliticaContrasena() {
    }

    public static boolean esComun(String contrasena) {
        String normalizada = contrasena.trim().toLowerCase(Locale.ROOT);
        return COMUNES.contains(normalizada) || normalizada.chars().distinct().count() <= 1;
    }

    private static Set<String> leerLista() {
        try (InputStream entrada = Objects.requireNonNull(PoliticaContrasena.class.getResourceAsStream(LISTA), LISTA);
                BufferedReader lector = new BufferedReader(new InputStreamReader(entrada, StandardCharsets.UTF_8))) {
            return lector.lines().map(String::trim).filter(linea -> !linea.isEmpty()).collect(Collectors.toUnmodifiableSet());
        } catch (IOException excepcion) {
            throw new UncheckedIOException(excepcion);
        }
    }
}
