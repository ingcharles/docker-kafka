package com.facturacion.firma.infrastructure.crypto;

import java.security.GeneralSecurityException;

import jakarta.enterprise.context.ApplicationScoped;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.security.CifradoAesGcm;
import com.facturacion.firma.domain.port.Cifrador;
import com.facturacion.firma.shared.error.FirmaError;

/**
 * Cifrado en reposo (AES-256-GCM) para el contenido del .p12 y su
 * contraseña antes de guardarlos en {@code certificado_digital} — nada de
 * material criptográfico de la empresa se persiste jamás en claro.
 * <p>
 * La clave maestra configurada ({@code firma.cifrado.clave-maestra}) puede
 * tener cualquier longitud (se generó con {@code openssl rand -base64 24}
 * al armar el stack) — se deriva de ella una clave AES-256 aplicando
 * SHA-256, en vez de exigir que el operador provea exactamente 32 bytes.
 * Como el secreto de entrada ya es aleatorio de alta entropía (no una
 * contraseña elegida por un humano), un hash simple es suficiente aquí; no
 * hace falta un KDF con costo computacional como PBKDF2/Argon2.
 */
@ApplicationScoped
public class CifradoService implements Cifrador {

    private final CifradoAesGcm cifrado;

    public CifradoService(@ConfigProperty(name = "firma.cifrado.clave-maestra") String claveMaestra) {
        try {
            this.cifrado = new CifradoAesGcm(claveMaestra);
        } catch (GeneralSecurityException excepcion) {
            throw new ErrorInternoException(excepcion, FirmaError.CLAVE_CIFRADO_NO_DERIVABLE);
        }
    }

    public byte[] cifrar(byte[] datosClaros) {
        try {
            return cifrado.cifrar(datosClaros);
        } catch (GeneralSecurityException excepcion) {
            throw new ErrorInternoException(excepcion, FirmaError.CIFRADO_FALLIDO);
        }
    }

    public byte[] descifrar(byte[] datosCifrados) {
        try {
            return cifrado.descifrar(datosCifrados);
        } catch (GeneralSecurityException excepcion) {
            throw new ErrorInternoException(excepcion, FirmaError.DESCIFRADO_FALLIDO);
        }
    }
}
