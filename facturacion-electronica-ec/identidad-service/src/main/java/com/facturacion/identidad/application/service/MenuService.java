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
import com.facturacion.identidad.domain.repository.RolPlataformaRepository;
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

    private final UsuarioEmpresaRolRepository empresaRolRepository;
    private final AccesoRepository accesoRepository;
    private final MenuResponseMapper mapper;
    private final RolPlataformaRepository rolPlataformaRepository;

    @Inject
    public MenuService(UsuarioEmpresaRolRepository empresaRolRepository, AccesoRepository accesoRepository,
            MenuResponseMapper mapper, RolPlataformaRepository rolPlataformaRepository) {
        this.empresaRolRepository = empresaRolRepository;
        this.accesoRepository = accesoRepository;
        this.mapper = mapper;
        this.rolPlataformaRepository = rolPlataformaRepository;
    }

    @WithSession
    public Uni<MenuResponse> obtener(UUID usuarioId, String ruc) {
        // A la cuenta se le suman los roles de plataforma que tenga, sean cuales sean.
        return rolPlataformaRepository.listarRoles(usuarioId).chain(dePlataforma -> {
            List<String> base = Stream.concat(Stream.of(ROL_BASE), dePlataforma.stream()).toList();
            if (ruc == null || ruc.isBlank()) {
                return empresaRolRepository.findByUsuarioId(usuarioId)
                    .chain(empresas -> armar(null, base, null, !empresas.isEmpty()));
            }
            return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
                .onItem().ifNull().failWith(() -> new SinAsociacionException(ruc))
                .chain(miembro -> armar(ruc, Stream.concat(base.stream(), Stream.of(miembro.getRol().name())).toList(),
                    miembro, true));
        });
    }

    private Uni<MenuResponse> armar(String ruc, List<String> roles, UsuarioEmpresaRol miembro, boolean conEmpresa) {
        Uni<Map<String, EfectoPermiso>> excepciones = miembro == null
            ? Uni.createFrom().item(Map.of())
            : accesoRepository.listarExcepcionesDeMiembro(miembro.getId());
        // Una sesión reactiva no admite consultas en paralelo: una tras otra.
        return accesoRepository.listarPermisosDeRoles(roles)
            .chain(deLosRoles -> excepciones
                .chain(deLaPersona -> accesoRepository.listarOpcionesMenu(conEmpresa)
                    .map(opciones -> mapper.convertir(ruc, PermisosEfectivos.calcular(deLosRoles, deLaPersona), opciones))));
    }
}
