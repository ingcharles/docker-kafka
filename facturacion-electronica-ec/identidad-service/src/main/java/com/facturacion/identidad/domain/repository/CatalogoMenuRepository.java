package com.facturacion.identidad.domain.repository;

import java.util.List;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionCatalogo;

/** Puerto del catálogo del menú: módulos y pantallas con sus iconos. Las páginas se cortan en la base de datos. */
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

    Uni<ResultadoPagina<OpcionCatalogo>> listarOpciones(int page, int limit, String modulo, List<Orden> orden);

    /** La opción, o {@code null} si no existe. */
    Uni<OpcionCatalogo> buscarOpcion(String modulo, String ruta);

    Uni<Void> crearOpcion(OpcionCatalogo opcion);

    /** {@code false} si la opción no existe. */
    Uni<Boolean> actualizarOpcion(OpcionCatalogo opcion);

    /** {@code false} si la opción no existe. */
    Uni<Boolean> eliminarOpcion(String modulo, String ruta);

    Uni<Boolean> existePermiso(String permiso);
}
