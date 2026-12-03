package com.facturacion.notificacion.domain.model.vo;

import java.util.Base64;
import java.util.Optional;

import com.facturacion.commons.imagen.TipoImagen;

/**
 * El logo de la empresa (ajuste {@code ride.logo}, que viaja en base64): una imagen PNG o JPEG. El tipo se decide por los
 * primeros bytes, no por ningún nombre.
 */
public record LogoEmpresa(byte[] datos, String tipoContenido) {

    /** Identificador con que el logo viaja incrustado en el correo: {@code <img src="cid:logo@facturacion">}. */
    public static final String CID = "logo@facturacion";

    /**
     * Lee el logo desde su base64. Devuelve vacío si no hay valor y falla con {@link IllegalArgumentException} si no es
     * base64 o no es una imagen PNG/JPEG (el llamador decide: el correo sale sin logo).
     */
    public static Optional<LogoEmpresa> crearDesdeBase64(String base64) {
        if (base64 == null || base64.isBlank()) {
            return Optional.empty();
        }
        byte[] datos = Base64.getDecoder().decode(base64.trim());
        return Optional.of(TipoImagen.detectar(datos)
            .map(tipo -> new LogoEmpresa(datos, tipo.tipoContenido()))
            .orElseThrow(() -> new IllegalArgumentException("El logo no es una imagen PNG ni JPEG")));
    }
}
