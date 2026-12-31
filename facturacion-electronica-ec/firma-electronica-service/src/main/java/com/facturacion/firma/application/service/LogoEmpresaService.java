package com.facturacion.firma.application.service;

import java.util.Base64;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.imagen.ReductorImagen;
import com.facturacion.commons.imagen.TipoImagen;
import com.facturacion.commons.reactive.TrabajoBloqueante;
import com.facturacion.firma.application.dto.LogoResponse;
import com.facturacion.firma.domain.model.entity.Empresa;
import com.facturacion.firma.domain.repository.EmpresaRepository;
import com.facturacion.firma.shared.error.FirmaError;
import com.facturacion.firma.shared.exception.LogoInvalidoException;

/**
 * Logo de la empresa para el RIDE. Se guarda en la tabla {@code empresa} y, al subirlo o quitarlo, se publica como el
 * ajuste {@value #CLAVE_RIDE_LOGO} (base64) por el tópico de configuración que ya consumen los demás servicios:
 * comprobantes-service lo lee al generar el RIDE sin llamar a este servicio. Al subirlo se reduce a lo que se llega a ver
 * (banner, correo y RIDE).
 */
@ApplicationScoped
public class LogoEmpresaService {

    /** Ajuste con el que el logo viaja a comprobantes-service. */
    public static final String CLAVE_RIDE_LOGO = "ride.logo";

    /** Tope del archivo: el logo viaja en base64 por Kafka (límite por defecto 1 MB por mensaje). */
    static final int MAXIMO_BYTES = 200 * 1024;

    /** Lado mayor en píxeles con el que se guarda: alcanza para el RIDE impreso y las pantallas de alta densidad. */
    static final int MAXIMO_LADO = 600;

    /** El logo y su tipo MIME, tal como se devuelve al cliente. */
    public record Logo(byte[] contenido, String tipo) {
    }

    private final EmpresaRepository empresaRepository;
    private final ConfiguracionEmpresaService configuracionService;

    @Inject
    public LogoEmpresaService(EmpresaRepository empresaRepository, ConfiguracionEmpresaService configuracionService) {
        this.empresaRepository = empresaRepository;
        this.configuracionService = configuracionService;
    }

    @WithTransaction
    public Uni<LogoResponse> subir(UUID empresaId, byte[] contenido) {
        String tipo = detectarTipo(contenido);
        return TrabajoBloqueante.ejecutar(() -> reducir(contenido))
            .chain(logo -> buscar(empresaId).onItem().transformToUni(empresa -> empresaRepository
                .actualizarLogo(empresaId, logo, tipo)
                .chain(() -> configuracionService.publicarAjusteDerivado(empresa, CLAVE_RIDE_LOGO,
                    Base64.getEncoder().encodeToString(logo)))
                .replaceWith(new LogoResponse(tipo, logo.length))));
    }

    @WithSession
    public Uni<Logo> obtener(UUID empresaId) {
        return buscar(empresaId).map(empresa -> {
            if (empresa.getLogo() == null) {
                throw new NoEncontradoException(FirmaError.LOGO_NO_ENCONTRADO, empresaId);
            }
            return new Logo(empresa.getLogo(), empresa.getLogoTipo());
        });
    }

    @WithTransaction
    public Uni<Void> eliminar(UUID empresaId) {
        return buscar(empresaId).onItem().transformToUni(empresa -> {
            if (empresa.getLogo() == null) {
                return Uni.createFrom().failure(new NoEncontradoException(FirmaError.LOGO_NO_ENCONTRADO, empresaId));
            }
            return empresaRepository.actualizarLogo(empresaId, null, null)
                .chain(() -> configuracionService.retirarAjusteDerivado(empresa, CLAVE_RIDE_LOGO));
        });
    }

    private Uni<Empresa> buscar(UUID empresaId) {
        return empresaRepository.findById(empresaId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(FirmaError.EMPRESA_NO_ENCONTRADA, empresaId));
    }

    /** El logo ya ajustado a {@value #MAXIMO_LADO} píxeles; el contenido tiene que haber pasado por {@link #detectarTipo}. */
    static byte[] reducir(byte[] contenido) {
        return TipoImagen.detectar(contenido)
            .flatMap(tipo -> ReductorImagen.reducir(contenido, tipo, MAXIMO_LADO))
            .orElseThrow(() -> new LogoInvalidoException(FirmaError.ARCHIVO_LOGO_ILEGIBLE));
    }

    /** Tipo MIME según los primeros bytes (no se confía en el nombre ni en el Content-Type que mande el cliente). */
    static String detectarTipo(byte[] contenido) {
        if (contenido == null || contenido.length == 0) {
            throw new LogoInvalidoException(FirmaError.LOGO_VACIO);
        }
        if (contenido.length > MAXIMO_BYTES) {
            throw new LogoInvalidoException(FirmaError.LOGO_MUY_GRANDE, contenido.length / 1024,
                MAXIMO_BYTES / 1024);
        }
        return TipoImagen.detectar(contenido).map(TipoImagen::tipoContenido)
            .orElseThrow(() -> new LogoInvalidoException(FirmaError.LOGO_TIPO_NO_ADMITIDO));
    }
}
