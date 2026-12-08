package com.facturacion.identidad.application.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.smallrye.mutiny.Uni;

import com.facturacion.identidad.application.dto.MenuResponse;
import com.facturacion.identidad.application.mapper.MenuResponseMapper;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.valueobject.PermisosEfectivos;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.shared.exception.SinAsociacionException;

/**
 * Calcula el menú y los permisos de una persona. Sin empresa vale solo lo de su cuenta (rol {@code USUARIO}); con
 * empresa se suman los permisos de su rol allí y se aplican sus excepciones (concedidos y denegados).
 */
@ApplicationScoped
public class MenuService {

    /** Rol que tiene toda persona autenticada: su propia cuenta. */
    public static final String ROL_BASE = "USUARIO";

    private final UsuarioEmpresaRolRepository empresaRolRepository;
    private final AccesoRepository accesoRepository;
    private final MenuResponseMapper mapper;

    @Inject
    public MenuService(UsuarioEmpresaRolRepository empresaRolRepository, AccesoRepository accesoRepository,
            MenuResponseMapper mapper) {
        this.empresaRolRepository = empresaRolRepository;
        this.accesoRepository = accesoRepository;
        this.mapper = mapper;
    }

    @WithSession
    public Uni<MenuResponse> obtener(UUID usuarioId, String ruc) {
        if (ruc == null || ruc.isBlank()) {
            return armar(null, List.of(ROL_BASE), null);
        }
        return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
            .onItem().ifNull().failWith(() -> new SinAsociacionException(ruc))
            .chain(miembro -> armar(ruc, List.of(ROL_BASE, miembro.getRol().name()), miembro));
    }

    private Uni<MenuResponse> armar(String ruc, List<String> roles, UsuarioEmpresaRol miembro) {
        Uni<Map<String, EfectoPermiso>> excepciones = miembro == null
            ? Uni.createFrom().item(Map.of())
            : accesoRepository.listarExcepcionesDeMiembro(miembro.getId());
        return Uni.combine().all()
            .unis(accesoRepository.listarPermisosDeRoles(roles), excepciones, accesoRepository.listarOpcionesMenu())
            .with((deLosRoles, deLaPersona, opciones) ->
                mapper.convertir(ruc, PermisosEfectivos.calcular(deLosRoles, deLaPersona), opciones));
    }
}
