package com.facturacion.identidad.application.service;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Stream;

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
 * Calcula el menú y los permisos de un usuario. Sin empresa vale solo lo de su cuenta (rol {@code USUARIO}); con
 * empresa se suman los permisos de su rol allí y se aplican sus excepciones (concedidos y denegados).
 */
@ApplicationScoped
public class MenuService {

    /** Rol que tiene todo usuario autenticado: su propia cuenta. */
    public static final String ROL_BASE = "USUARIO";

    /** Rol de quien administra la plataforma: no se asigna a una empresa, se suma cuando su correo es de super administrador. */
    public static final String ROL_SUPER_ADMIN = "SUPER_ADMIN";

    private final UsuarioEmpresaRolRepository empresaRolRepository;
    private final AccesoRepository accesoRepository;
    private final MenuResponseMapper mapper;
    private final TokenSuperAdminService superAdminService;

    @Inject
    public MenuService(UsuarioEmpresaRolRepository empresaRolRepository, AccesoRepository accesoRepository,
            MenuResponseMapper mapper, TokenSuperAdminService superAdminService) {
        this.empresaRolRepository = empresaRolRepository;
        this.accesoRepository = accesoRepository;
        this.mapper = mapper;
        this.superAdminService = superAdminService;
    }

    @WithSession
    public Uni<MenuResponse> obtener(UUID usuarioId, String ruc) {
        return superAdminService.esSuperAdmin(usuarioId).chain(esSuperAdmin -> {
            List<String> base = Boolean.TRUE.equals(esSuperAdmin) ? List.of(ROL_BASE, ROL_SUPER_ADMIN) : List.of(ROL_BASE);
            if (ruc == null || ruc.isBlank()) {
                return armar(null, base, null);
            }
            return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
                .onItem().ifNull().failWith(() -> new SinAsociacionException(ruc))
                .chain(miembro -> armar(ruc, Stream.concat(base.stream(), Stream.of(miembro.getRol().name())).toList(),
                    miembro));
        });
    }

    private Uni<MenuResponse> armar(String ruc, List<String> roles, UsuarioEmpresaRol miembro) {
        Uni<Map<String, EfectoPermiso>> excepciones = miembro == null
            ? Uni.createFrom().item(Map.of())
            : accesoRepository.listarExcepcionesDeMiembro(miembro.getId());
        // Una sesión reactiva no admite consultas en paralelo: una tras otra.
        return accesoRepository.listarPermisosDeRoles(roles)
            .chain(deLosRoles -> excepciones
                .chain(deLaPersona -> accesoRepository.listarOpcionesMenu()
                    .map(opciones -> mapper.convertir(ruc, PermisosEfectivos.calcular(deLosRoles, deLaPersona), opciones))));
    }
}
