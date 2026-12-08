package com.facturacion.identidad.application.service;

import java.util.Objects;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.repository.EstablecimientoLocalRepository;
import com.facturacion.identidad.domain.repository.PuntoEmisionLocalRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Confirma que un establecimiento y un punto de emisión existan y estén activos para un ruc, según la réplica local
 * que identidad mantiene desde firma-electronica. Lo usan las api-keys, el alcance de un miembro y el token web.
 */
@ApplicationScoped
public class ValidadorDeAlcance {

    private final EstablecimientoLocalRepository establecimientoLocalRepository;
    private final PuntoEmisionLocalRepository puntoEmisionLocalRepository;

    @Inject
    public ValidadorDeAlcance(EstablecimientoLocalRepository establecimientoLocalRepository,
            PuntoEmisionLocalRepository puntoEmisionLocalRepository) {
        this.establecimientoLocalRepository = establecimientoLocalRepository;
        this.puntoEmisionLocalRepository = puntoEmisionLocalRepository;
    }

    /** El código fijado en la asociación del miembro manda; si no tiene restricción vale lo que se pida (o nada). */
    public String resolverCodigo(String delMiembro, String pedido, UsuarioEmpresaRol asociacion) {
        if (delMiembro == null) {
            return pedido;
        }
        if (pedido != null && !delMiembro.equals(pedido)) {
            throw new SinPermisoException(IdentidadError.ALCANCE_FUERA_DEL_MIEMBRO, asociacion.getRuc(),
                Objects.toString(asociacion.getEstablecimiento(), ""),
                Objects.toString(asociacion.getPuntoEmision(), ""));
        }
        return delMiembro;
    }

    /** Sin establecimiento no hay nada que validar; un punto de emisión sin establecimiento es un error de negocio. */
    public Uni<Void> validar(String ruc, String establecimiento, String puntoEmision) {
        if (establecimiento == null) {
            if (puntoEmision != null) {
                return Uni.createFrom().failure(
                    new ErrorNegocioException(IdentidadError.PUNTO_EMISION_SIN_ESTABLECIMIENTO));
            }
            return Uni.createFrom().voidItem();
        }
        return establecimientoLocalRepository.findByRucAndCodigo(ruc, establecimiento)
            .onItem().transformToUni(encontrado -> {
                if (encontrado == null || !encontrado.isActivo()) {
                    return Uni.createFrom().failure(new NoEncontradoException(
                        IdentidadError.ESTABLECIMIENTO_ACTIVO_NO_ENCONTRADO, establecimiento, ruc));
                }
                if (puntoEmision == null) {
                    return Uni.createFrom().voidItem();
                }
                return puntoEmisionLocalRepository
                    .findByRucAndEstablecimientoCodigoAndCodigo(ruc, establecimiento, puntoEmision)
                    .onItem().transformToUni(punto -> {
                        if (punto == null || !punto.isActivo()) {
                            return Uni.createFrom().failure(new NoEncontradoException(
                                IdentidadError.PUNTO_EMISION_ACTIVO_NO_ENCONTRADO, puntoEmision, establecimiento, ruc));
                        }
                        return Uni.createFrom().voidItem();
                    });
            });
    }
}
