package com.facturacion.identidad.domain.repository;

import java.util.List;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;

/** Puerto del catálogo del menú: módulos y el árbol de opciones (carpetas y pantallas). Las páginas se cortan en la base de datos. */
public interface CatalogoMenuRepository {

    Uni<ResultadoPagina<ModuloCatalogo>> listarModulos(int page, int limit, String texto, List<Orden> orden);

    /** El módulo, o {@code null} si no existe. */
    Uni<ModuloCatalogo> buscarModulo(String codigo);

    /** Crea el módulo y, en la misma transacción, sus tres permisos (access, read y write). */
    Uni<Void> crearModulo(String codigo, String etiqueta, int orden, String icono);

    /** {@code false} si el módulo no existe. */
    Uni<Boolean> actualizarModulo(String codigo, String etiqueta, int orden, String icono);

    /** Borra el módulo con sus permisos, y con ellos lo que los roles y los usuarios tenían asignado. */
    Uni<Void> eliminarModulo(String codigo);

    /** Las opciones que cuelgan de {@code padre} (todas si es nulo), de {@code modulo} (todas si es nulo) y que contienen el texto. */
    Uni<ResultadoPagina<OpcionMenu>> listarOpciones(int page, int limit, String padre, String modulo, String texto,
            List<Orden> orden);

    /** La opción, o {@code null} si no existe. */
    Uni<OpcionMenu> buscarOpcion(String codigo);

    /** La pantalla de ese módulo y esa ruta, o {@code null} si no existe. */
    Uni<OpcionMenu> buscarPantalla(String modulo, String ruta);

    Uni<Void> crearOpcion(OpcionMenu opcion);

    /** {@code false} si la opción no existe. */
    Uni<Boolean> actualizarOpcion(OpcionMenu opcion);

    /** Borra una opción sin nada dentro. */
    Uni<Void> eliminarOpcion(String codigo);

    Uni<Boolean> existePermiso(String permiso);
}
