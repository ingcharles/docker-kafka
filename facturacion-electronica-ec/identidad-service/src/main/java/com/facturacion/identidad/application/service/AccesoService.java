package com.facturacion.identidad.application.service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.exception.SinPermisoException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.identidad.application.dto.ExcepcionPermisoResponse;
import com.facturacion.identidad.application.dto.PermisoCatalogoResponse;
import com.facturacion.identidad.application.dto.PermisoDeRolResponse;
import com.facturacion.identidad.application.dto.RolCatalogoResponse;
import com.facturacion.identidad.application.mapper.AccesoResponseMapper;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.valueobject.PermisoCatalogo;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Administración de accesos. El catálogo de roles y lo que da cada rol es de toda la plataforma: lo cambia solo un super
 * administrador. Las excepciones de un usuario dentro de una empresa las gestiona un ADMIN de esa empresa, que no puede
 * tocar las suyas (así nadie se quita o se da permisos a sí mismo).
 */
@ApplicationScoped
public class AccesoService {

    public static final Set<String> CAMPOS_ORDENABLES_ROLES = Set.of("codigo", "nombre", "descripcion", "permisos");
    public static final Set<String> CAMPOS_ORDENABLES_PERMISOS = Set.of("codigo", "modulo", "accion", "descripcion");
    public static final Set<String> CAMPOS_ORDENABLES_PERMISOS_DE_ROL = Set.of("permiso", "modulo", "accion", "asignado");
    public static final Set<String> CAMPOS_ORDENABLES_EXCEPCIONES = Set.of("permiso", "efecto");

    private final AccesoRepository accesoRepository;
    private final UsuarioEmpresaRolRepository empresaRolRepository;
    private final UsuarioService usuarioService;
    private final TokenSuperAdminService superAdminService;
    private final AccesoResponseMapper mapper;

    @Inject
    public AccesoService(AccesoRepository accesoRepository, UsuarioEmpresaRolRepository empresaRolRepository,
            UsuarioService usuarioService, TokenSuperAdminService superAdminService, AccesoResponseMapper mapper) {
        this.accesoRepository = accesoRepository;
        this.empresaRolRepository = empresaRolRepository;
        this.usuarioService = usuarioService;
        this.superAdminService = superAdminService;
        this.mapper = mapper;
    }

    @WithSession
    public Uni<PaginadoResponse<RolCatalogoResponse>> listarRoles(int page, int limit, Boolean asignable, List<Orden> orden) {
        return accesoRepository.listarRoles(page, limit, asignable, orden)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirRol).toList(), page, limit,
                pagina.total()));
    }

    @WithSession
    public Uni<PaginadoResponse<PermisoCatalogoResponse>> listarPermisos(int page, int limit, String modulo, String texto,
            List<Orden> orden) {
        return accesoRepository.listarPermisos(page, limit, modulo, texto, orden)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirPermiso).toList(), page, limit,
                pagina.total()));
    }

    @WithSession
    public Uni<PaginadoResponse<PermisoDeRolResponse>> listarPermisosDeRol(String rol, Boolean asignado, int page, int limit,
            List<Orden> orden) {
        return exigirRol(rol)
            .chain(() -> accesoRepository.listarPermisosDeRol(page, limit, rol, asignado, orden))
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirPermisoDeRol).toList(), page,
                limit, pagina.total()));
    }

    /** Hace que el rol dé el permiso. Solo un super administrador. */
    @WithTransaction
    public Uni<PermisoDeRolResponse> asignarPermisoARol(UUID solicitanteId, String rol, String permiso) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirRol(rol))
            .chain(() -> exigirPermiso(permiso))
            .chain(catalogo -> accesoRepository.asignarPermisoARol(rol, permiso)
                .replaceWith(mapper.convertirPermisoDeRol(convertirAsignado(catalogo, true))));
    }

    /** Quita el permiso al rol. Solo un super administrador. */
    @WithTransaction
    public Uni<Void> quitarPermisoDeRol(UUID solicitanteId, String rol, String permiso) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirRol(rol))
            .chain(() -> accesoRepository.quitarPermisoDeRol(rol, permiso))
            .onItem().transformToUni(quitado -> Boolean.TRUE.equals(quitado)
                ? Uni.createFrom().voidItem()
                : Uni.createFrom().failure(new NoEncontradoException(IdentidadError.PERMISO_NO_ASIGNADO_AL_ROL, rol, permiso)));
    }

    @WithSession
    public Uni<PaginadoResponse<ExcepcionPermisoResponse>> listarExcepciones(UUID solicitanteId, String ruc, UUID usuarioId,
            int page, int limit, List<Orden> orden) {
        return usuarioService.exigirAdmin(solicitanteId, ruc)
            .chain(() -> buscarMiembro(ruc, usuarioId))
            .chain(miembro -> accesoRepository.listarExcepciones(page, limit, miembro.getId(), orden))
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirExcepcion).toList(), page, limit,
                pagina.total()));
    }

    /** Crea o cambia la excepción de un usuario. Un ADMIN de la empresa, y nunca sobre sí mismo. */
    @WithTransaction
    public Uni<ExcepcionPermisoResponse> guardarExcepcion(UUID solicitanteId, String ruc, UUID usuarioId, String permiso,
            EfectoPermiso efecto) {
        return usuarioService.exigirAdmin(solicitanteId, ruc)
            .chain(() -> solicitanteId.equals(usuarioId)
                ? Uni.createFrom().<UsuarioEmpresaRol>failure(new SinPermisoException(IdentidadError.EXCEPCION_PROPIA))
                : buscarMiembro(ruc, usuarioId))
            .chain(miembro -> exigirPermiso(permiso)
                .chain(catalogo -> accesoRepository.guardarExcepcion(miembro.getId(), permiso, efecto)
                    .replaceWith(new ExcepcionPermisoResponse(permiso, catalogo.descripcion(), efecto))));
    }

    /** Quita la excepción de un usuario. Un ADMIN de la empresa, y nunca sobre sí mismo. */
    @WithTransaction
    public Uni<Void> eliminarExcepcion(UUID solicitanteId, String ruc, UUID usuarioId, String permiso) {
        return usuarioService.exigirAdmin(solicitanteId, ruc)
            .chain(() -> solicitanteId.equals(usuarioId)
                ? Uni.createFrom().<UsuarioEmpresaRol>failure(new SinPermisoException(IdentidadError.EXCEPCION_PROPIA))
                : buscarMiembro(ruc, usuarioId))
            .chain(miembro -> accesoRepository.eliminarExcepcion(miembro.getId(), permiso))
            .onItem().transformToUni(eliminada -> Boolean.TRUE.equals(eliminada)
                ? Uni.createFrom().voidItem()
                : Uni.createFrom().failure(new NoEncontradoException(IdentidadError.EXCEPCION_NO_ENCONTRADA, permiso)));
    }

    private Uni<UsuarioEmpresaRol> buscarMiembro(String ruc, UUID usuarioId) {
        return empresaRolRepository.findByUsuarioIdAndRuc(usuarioId, ruc)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.MIEMBRO_NO_ASOCIADO_AL_RUC, usuarioId, ruc));
    }

    private Uni<Void> exigirRol(String rol) {
        return accesoRepository.existeRol(rol).onItem().transformToUni(existe -> Boolean.TRUE.equals(existe)
            ? Uni.createFrom().voidItem()
            : Uni.createFrom().failure(new NoEncontradoException(IdentidadError.ROL_NO_ENCONTRADO, rol)));
    }

    private Uni<PermisoCatalogo> exigirPermiso(String permiso) {
        return accesoRepository.buscarPermiso(permiso)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.PERMISO_NO_ENCONTRADO, permiso));
    }

    private static com.facturacion.identidad.domain.model.valueobject.PermisoDeRol convertirAsignado(PermisoCatalogo catalogo,
            boolean asignado) {
        return new com.facturacion.identidad.domain.model.valueobject.PermisoDeRol(catalogo.codigo(), catalogo.modulo(),
            catalogo.accion(), catalogo.descripcion(), asignado);
    }
}
