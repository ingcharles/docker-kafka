package com.facturacion.identidad.infrastructure.crypto;

import java.security.GeneralSecurityException;
import java.util.Optional;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.enterprise.event.Observes;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import io.quarkus.runtime.StartupEvent;

import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.security.CifradoAesGcm;
import com.facturacion.identidad.domain.port.CifradoDeSecretos;
import com.facturacion.identidad.shared.error.IdentidadError;

/** La clave ({@code IDENTIDAD_CIFRADO_CLAVE}) solo es obligatoria con el segundo factor habilitado. */
@ApplicationScoped
public class CifradoDeSecretosAesGcm implements CifradoDeSecretos {

    private final Optional<String> clave;
    private final boolean segundoFactorHabilitado;

    public CifradoDeSecretosAesGcm(@ConfigProperty(name = "identidad.cifrado.clave") Optional<String> clave,
            @ConfigProperty(name = "identidad.segundo-factor.habilitado") boolean segundoFactorHabilitado) {
        this.clave = clave.filter(valor -> !valor.isBlank());
        this.segundoFactorHabilitado = segundoFactorHabilitado;
    }

    void comprobarClave(@Observes StartupEvent evento) {
        if (segundoFactorHabilitado && clave.isEmpty()) {
            throw new IllegalStateException("SEGUNDO_FACTOR_HABILITADO=true exige IDENTIDAD_CIFRADO_CLAVE");
        }
    }

    @Override
    public byte[] cifrar(byte[] datosClaros) {
        try {
            return crearCifrado().cifrar(datosClaros);
        } catch (GeneralSecurityException excepcion) {
            throw new ErrorInternoException(excepcion, IdentidadError.CIFRADO_FALLIDO);
        }
    }

    @Override
    public byte[] descifrar(byte[] datosCifrados) {
        try {
            return crearCifrado().descifrar(datosCifrados);
        } catch (GeneralSecurityException excepcion) {
            throw new ErrorInternoException(excepcion, IdentidadError.CIFRADO_FALLIDO);
        }
    }

    private CifradoAesGcm crearCifrado() throws GeneralSecurityException {
        return new CifradoAesGcm(clave.orElseThrow(() -> new IllegalStateException("Falta IDENTIDAD_CIFRADO_CLAVE")));
    }
}
