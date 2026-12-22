package com.facturacion.identidad.application.service;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.identidad.application.dto.ActualizarModuloRequest;
import com.facturacion.identidad.application.dto.ActualizarOpcionMenuRequest;
import com.facturacion.identidad.application.dto.CrearModuloRequest;
import com.facturacion.identidad.application.dto.CrearOpcionMenuRequest;
import com.facturacion.identidad.application.dto.ModuloCatalogoResponse;
import com.facturacion.identidad.application.dto.OpcionCatalogoResponse;
import com.facturacion.identidad.application.mapper.AccesoResponseMapper;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.repository.CatalogoMenuRepository;
import com.facturacion.identidad.shared.error.IdentidadError;

/**
 * Administración del menú: los módulos del frontend y el árbol de opciones (carpetas y pantallas, con su icono). Lo que se ve en el menú
 * sale de estas tablas, así que cambiarlo afecta a toda la plataforma: lo cambia solo un super administrador. Crear un
 * módulo crea también sus tres permisos ({@code <modulo>:access|read|write}).
 */
@ApplicationScoped
public class CatalogoMenuService {

    public static final Set<String> CAMPOS_ORDENABLES_MODULOS = Set.of("codigo", "etiqueta", "orden", "opciones");
    public static final Set<String> CAMPOS_ORDENABLES_OPCIONES = Set.of("codigo", "ruta", "etiqueta", "orden", "permiso", "hijos");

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

    @WithSession
    public Uni<PaginadoResponse<ModuloCatalogoResponse>> listarModulos(int page, int limit, String texto, List<Orden> orden) {
        return repositorio.listarModulos(page, limit, texto, orden)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirModulo).toList(), page, limit,
                pagina.total()));
    }

    @WithTransaction
    public Uni<ModuloCatalogoResponse> crearModulo(UUID solicitanteId, CrearModuloRequest request) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> repositorio.buscarModulo(request.codigo()))
            .onItem().transformToUni(existente -> existente != null
                ? Uni.createFrom().<Void>failure(new ConflictoException(IdentidadError.MODULO_YA_EXISTE, request.codigo()))
                : repositorio.crearModulo(request.codigo(), request.etiqueta(), request.orden(), request.icono()))
            .chain(() -> exigirModulo(request.codigo()))
            .map(mapper::convertirModulo);
    }

    @WithTransaction
    public Uni<ModuloCatalogoResponse> actualizarModulo(UUID solicitanteId, String codigo, ActualizarModuloRequest request) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> repositorio.actualizarModulo(codigo, request.etiqueta(), request.orden(), request.icono()))
            .onItem().transformToUni(actualizado -> Boolean.TRUE.equals(actualizado)
                ? exigirModulo(codigo)
                : Uni.createFrom().<ModuloCatalogo>failure(new NoEncontradoException(IdentidadError.MODULO_NO_ENCONTRADO, codigo)))
            .map(mapper::convertirModulo);
    }

    /** Borra un módulo sin pantallas, con sus permisos. Si tiene pantallas se piden borrar antes. */
    @WithTransaction
    public Uni<Void> eliminarModulo(UUID solicitanteId, String codigo) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirModulo(codigo))
            .onItem().transformToUni(modulo -> modulo.opciones() > 0
                ? Uni.createFrom().<Void>failure(
                    new ConflictoException(IdentidadError.MODULO_CON_OPCIONES, codigo, modulo.opciones()))
                : repositorio.eliminarModulo(codigo));
    }

    @WithSession
    public Uni<PaginadoResponse<OpcionCatalogoResponse>> listarOpciones(String padre, String modulo, String texto, int page,
            int limit, List<Orden> orden) {
        return repositorio.listarOpciones(page, limit, vacioANulo(padre), vacioANulo(modulo), texto, orden)
            .map(pagina -> PaginadoResponse.of(pagina.items().stream().map(mapper::convertirOpcion).toList(), page, limit,
                pagina.total()));
    }

    @WithTransaction
    public Uni<OpcionCatalogoResponse> crearOpcion(UUID solicitanteId, CrearOpcionMenuRequest request) {
        OpcionMenu opcion = armarOpcion(request.codigo(), request.padre(), request.modulo(), request.ruta(), request.etiqueta(),
            request.orden(), request.permiso(), request.icono());
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> repositorio.buscarOpcion(opcion.codigo()))
            .onItem().transformToUni(existente -> existente != null
                ? Uni.createFrom().<Void>failure(new ConflictoException(IdentidadError.OPCION_YA_EXISTE, opcion.codigo()))
                : exigirOpcionValida(opcion))
            .chain(() -> repositorio.crearOpcion(opcion))
            .chain(() -> exigirOpcion(opcion.codigo()))
            .map(mapper::convertirOpcion);
    }

    @WithTransaction
    public Uni<OpcionCatalogoResponse> actualizarOpcion(UUID solicitanteId, String codigo, ActualizarOpcionMenuRequest request) {
        OpcionMenu opcion = armarOpcion(codigo, request.padre(), request.modulo(), request.ruta(), request.etiqueta(),
            request.orden(), request.permiso(), request.icono());
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirOpcion(codigo))
            .chain(() -> exigirOpcionValida(opcion))
            .chain(() -> repositorio.actualizarOpcion(opcion))
            .chain(() -> exigirOpcion(codigo))
            .map(mapper::convertirOpcion);
    }

    /** Borra una opción sin nada dentro. Si es una carpeta con opciones se piden mover o borrar antes. */
    @WithTransaction
    public Uni<Void> eliminarOpcion(UUID solicitanteId, String codigo) {
        return superAdminService.exigirSuperAdmin(solicitanteId)
            .chain(() -> exigirOpcion(codigo))
            .onItem().transformToUni(opcion -> opcion.hijos() > 0
                ? Uni.createFrom().<Void>failure(new ConflictoException(IdentidadError.OPCION_CON_HIJOS, codigo, opcion.hijos()))
                : repositorio.eliminarOpcion(codigo));
    }

    private Uni<ModuloCatalogo> exigirModulo(String codigo) {
        return repositorio.buscarModulo(codigo)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.MODULO_NO_ENCONTRADO, codigo));
    }

    private Uni<OpcionMenu> exigirOpcion(String codigo) {
        return repositorio.buscarOpcion(codigo)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(IdentidadError.OPCION_NO_ENCONTRADA, codigo));
    }

    /**
     * Una pantalla lleva módulo, ruta, permiso y carpeta padre; una carpeta no lleva módulo, ruta ni permiso. La pantalla
     * pide un permiso de su módulo y no repite la ruta de otra; el padre es una carpeta y no una opción de dentro de esta.
     */
    private Uni<Void> exigirOpcionValida(OpcionMenu opcion) {
        boolean tieneDatosDePantalla = opcion.modulo() != null || opcion.ruta() != null || opcion.permiso() != null;
        boolean estaCompleta = opcion.modulo() != null && opcion.ruta() != null && opcion.permiso() != null;
        if ((tieneDatosDePantalla && !estaCompleta) || (estaCompleta && opcion.padre() == null)) {
            return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.OPCION_INVALIDA, opcion.codigo()));
        }
        Uni<Void> pantalla = estaCompleta ? exigirPantallaValida(opcion) : Uni.createFrom().voidItem();
        return pantalla.chain(() -> exigirPadreValido(opcion));
    }

    private Uni<Void> exigirPantallaValida(OpcionMenu opcion) {
        return exigirModulo(opcion.modulo())
            .chain(() -> exigirPermisoDelModulo(opcion.modulo(), opcion.permiso()))
            .chain(() -> repositorio.buscarPantalla(opcion.modulo(), opcion.ruta()))
            .onItem().transformToUni(otra -> otra != null && !otra.codigo().equals(opcion.codigo())
                ? Uni.createFrom().<Void>failure(new ConflictoException(IdentidadError.OPCION_YA_EXISTE, otra.codigo()))
                : Uni.createFrom().voidItem());
    }

    /** El padre existe y es una carpeta; la opción no es su propio padre ni queda dentro de una opción suya. */
    private Uni<Void> exigirPadreValido(OpcionMenu opcion) {
        String padre = opcion.padre();
        if (padre == null) {
            return Uni.createFrom().voidItem();
        }
        if (padre.equals(opcion.codigo())) {
            return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.OPCION_PADRE_INVALIDO, opcion.codigo(), padre));
        }
        return exigirOpcion(padre).chain(elPadre -> elPadre.esPantalla()
            ? Uni.createFrom().<Void>failure(new ErrorNegocioException(IdentidadError.OPCION_PADRE_INVALIDO, opcion.codigo(), padre))
            : exigirQueNoSeaAncestro(opcion.codigo(), padre, elPadre.padre()));
    }

    /** Sube por los ancestros del nuevo padre: si aparece la propia opción, quedaría dentro de sí misma (un ciclo). */
    private Uni<Void> exigirQueNoSeaAncestro(String codigo, String padre, String ancestro) {
        if (ancestro == null) {
            return Uni.createFrom().voidItem();
        }
        if (ancestro.equals(codigo)) {
            return Uni.createFrom().failure(new ErrorNegocioException(IdentidadError.OPCION_PADRE_INVALIDO, codigo, padre));
        }
        return exigirOpcion(ancestro).chain(siguiente -> exigirQueNoSeaAncestro(codigo, padre, siguiente.padre()));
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

    private static OpcionMenu armarOpcion(String codigo, String padre, String modulo, String ruta, String etiqueta, Integer orden,
            String permiso, String icono) {
        return new OpcionMenu(codigo, vacioANulo(padre), vacioANulo(modulo), vacioANulo(ruta), etiqueta, orden,
            vacioANulo(permiso), vacioANulo(icono), 0);
    }

    private static String vacioANulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }
}
