package com.facturacion.identidad.application.service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.identidad.application.dto.ActualizarModuloRequest;
import com.facturacion.identidad.application.dto.ActualizarOpcionRequest;
import com.facturacion.identidad.application.dto.CrearModuloRequest;
import com.facturacion.identidad.application.dto.CrearOpcionRequest;
import com.facturacion.identidad.application.dto.ModuloCatalogoResponse;
import com.facturacion.identidad.application.dto.OpcionCatalogoResponse;
import com.facturacion.identidad.application.mapper.AccesoResponseMapper;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionCatalogo;
import com.facturacion.identidad.domain.repository.CatalogoMenuRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Administración del menú: los módulos del frontend y sus pantallas, con el icono de cada una. Lo que se ve en el menú
 * sale de estas tablas, así que cambiarlo afecta a toda la plataforma: lo cambia solo un super administrador. Crear un
 * módulo crea también sus tres permisos ({@code <modulo>:access|read|write}).
 */
@ApplicationScoped
public class CatalogoMenuService {

    public static final Set<String> CAMPOS_ORDENABLES_MODULOS = Set.of("codigo", "etiqueta", "orden", "opciones");
    public static final Set<String> CAMPOS_ORDENABLES_OPCIONES = Set.of("ruta", "etiqueta", "orden", "permiso");

    private static final String SEPARADOR_PERMISO = ":";

    private final CatalogoMenuRepository repositorio;
    private final TokenSuperAdminService superAdminService;
    private final AccesoResponseMapper mapper;

    @Inject
    public CatalogoMenuService(CatalogoMenuRepository repositorio, TokenSuperAdminService superAdminService,
            AccesoResponseMapper mapper) {
        this.repositorio = repositorio;
        this.superAdminService = superAdminService;
        this.mapper = mapper;
    }

    public Uni<PaginadoResponse<ModuloCatalogoResponse>> listarModulos(int page, int limit, String texto, List<Orden> orden) {
        return repositorio.listarModulos(page, limit, texto, orden)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirModulo).toList(), page, limit,
                pagina.total()));
    }

    public Uni<ModuloCatalogoResponse> crearModulo(UUID solicitanteId, CrearModuloRequest request) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> repositorio.buscarModulo(request.codigo()))
            .onItem().transformToUni(existente -> existente != null
                ? Uni.createFrom().<Void>failure(new ConflictoException(IdentidadError.MODULO_YA_EXISTE, request.codigo()))
                : repositorio.crearModulo(request.codigo(), request.etiqueta(), request.orden(), request.icono()))
            .chain(() -> exigirModulo(request.codigo()))
            .map(mapper::convertirModulo);
    }

    public Uni<ModuloCatalogoResponse> actualizarModulo(UUID solicitanteId, String codigo, ActualizarModuloRequest request) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> repositorio.actualizarModulo(codigo, request.etiqueta(), request.orden(), request.icono()))
            .onItem().transformToUni(actualizado -> Boolean.TRUE.equals(actualizado)
                ? exigirModulo(codigo)
                : Uni.createFrom().<ModuloCatalogo>failure(new NoEncontradoException(IdentidadError.MODULO_NO_ENCONTRADO, codigo)))
            .map(mapper::convertirModulo);
    }

    /** Borra un módulo sin pantallas, con sus permisos. Si tiene pantallas se piden borrar antes. */
    public Uni<Void> eliminarModulo(UUID solicitanteId, String codigo) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirModulo(codigo))
            .onItem().transformToUni(modulo -> modulo.opciones() > 0
                ? Uni.createFrom().<Void>failure(
                    new ConflictoException(IdentidadError.MODULO_CON_OPCIONES, codigo, modulo.opciones()))
                : repositorio.eliminarModulo(codigo));
    }

    public Uni<PaginadoResponse<OpcionCatalogoResponse>> listarOpciones(String modulo, int page, int limit, List<Orden> orden) {
        return exigirModulo(modulo)
            .chain(() -> repositorio.listarOpciones(page, limit, modulo, orden))
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirOpcion).toList(), page, limit,
                pagina.total()));
    }

    public Uni<OpcionCatalogoResponse> crearOpcion(UUID solicitanteId, String modulo, CrearOpcionRequest request) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirModulo(modulo))
            .chain(() -> exigirPermisoDelModulo(modulo, request.permiso()))
            .chain(() -> repositorio.buscarOpcion(modulo, request.ruta()))
            .onItem().transformToUni(existente -> existente != null
                ? Uni.createFrom().<Void>failure(new ConflictoException(IdentidadError.OPCION_YA_EXISTE, modulo, request.ruta()))
                : repositorio.crearOpcion(armarOpcion(modulo, request.ruta(), request.etiqueta(), request.orden(),
                    request.permiso(), request.icono())))
            .chain(() -> exigirOpcion(modulo, request.ruta()))
            .map(mapper::convertirOpcion);
    }

    public Uni<OpcionCatalogoResponse> actualizarOpcion(UUID solicitanteId, String modulo, String ruta,
            ActualizarOpcionRequest request) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirOpcion(modulo, ruta))
            .chain(() -> exigirPermisoDelModulo(modulo, request.permiso()))
            .chain(() -> repositorio.actualizarOpcion(armarOpcion(modulo, ruta, request.etiqueta(), request.orden(),
                request.permiso(), request.icono())))
            .chain(() -> exigirOpcion(modulo, ruta))
            .map(mapper::convertirOpcion);
    }

    public Uni<Void> eliminarOpcion(UUID solicitanteId, String modulo, String ruta) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> repositorio.eliminarOpcion(modulo, ruta))
            .onItem().transformToUni(eliminada -> Boolean.TRUE.equals(eliminada)
                ? Uni.createFrom().voidItem()
                : Uni.createFrom().failure(new NoEncontradoException(IdentidadError.OPCION_NO_ENCONTRADA, modulo, ruta)));
    }

    private Uni<ModuloCatalogo> exigirModulo(String codigo) {
        return repositorio.buscarModulo(codigo)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.MODULO_NO_ENCONTRADO, codigo));
    }

    private Uni<OpcionCatalogo> exigirOpcion(String modulo, String ruta) {
        return repositorio.buscarOpcion(modulo, ruta)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.OPCION_NO_ENCONTRADA, modulo, ruta));
    }

    /** Una pantalla pide un permiso de su propio módulo, y ese permiso debe existir. */
    private Uni<Void> exigirPermisoDelModulo(String modulo, String permiso) {
        if (!permiso.startsWith(modulo + SEPARADOR_PERMISO)) {
            return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.PERMISO_DE_OTRO_MODULO, permiso, modulo));
        }
        return repositorio.existePermiso(permiso).onItem().transformToUni(existe -> Boolean.TRUE.equals(existe)
            ? Uni.createFrom().voidItem()
            : Uni.createFrom().failure(new NoEncontradoException(IdentidadError.PERMISO_NO_ENCONTRADO, permiso)));
    }

    private static OpcionCatalogo armarOpcion(String modulo, String ruta, String etiqueta, Integer orden, String permiso,
            String icono) {
        return new OpcionCatalogo(modulo, ruta, etiqueta, orden, permiso, icono);
    }
}
