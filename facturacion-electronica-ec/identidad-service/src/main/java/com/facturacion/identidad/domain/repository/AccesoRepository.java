package com.facturacion.identidad.domain.repository;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.valueobject.ExcepcionPermiso;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.model.valueobject.PermisoCatalogo;
import com.facturacion.identidad.domain.model.valueobject.PermisoDeRol;
import com.facturacion.identidad.domain.model.valueobject.RolCatalogo;

/** Catálogo de módulos, permisos y menú, y las excepciones por usuario (ver la migración V11). */
public interface AccesoRepository {

    /** Los permisos que dan esos roles. */
    Uni<Set<String>> listarPermisosDeRoles(Collection<String> roles);

    /** Las excepciones de un usuario en una empresa, por permiso. */
    Uni<Map<String, EfectoPermiso>> listarExcepcionesDeMiembro(UUID miembroId);

    /** Todas las opciones del menú (carpetas y pantallas): el árbol se arma con su {@code padre}. */
    Uni<List<OpcionMenu>> listarOpcionesMenu(boolean conEmpresa);


    /** Una página de roles; el corte y el orden los hace la base. Campos de orden: codigo, nombre, descripcion, permisos. {@code asignable} filtra los que se pueden dar a una persona de una empresa (null = todos). */
    Uni<ResultadoPagina<RolCatalogo>> listarRoles(int page, int limit, Boolean asignable, List<Orden> orden);

    /** Una página del catálogo de permisos, con filtro por módulo y por texto (código o descripción). */
    Uni<ResultadoPagina<PermisoCatalogo>> listarPermisos(int page, int limit, String modulo, String texto, List<Orden> orden);

    /** Una página de todo el catálogo de permisos con la marca de cuáles da el rol; {@code asignado} filtra si no es nulo. */
    Uni<ResultadoPagina<PermisoDeRol>> listarPermisosDeRol(int page, int limit, String rol, Boolean asignado,
            List<Orden> orden);

    /** Una página de las excepciones de un usuario en una empresa. */
    Uni<ResultadoPagina<ExcepcionPermiso>> listarExcepciones(int page, int limit, UUID miembroId, List<Orden> orden);

    Uni<Boolean> existeRol(String rol);

    /** El permiso del catálogo, o {@code null} si no existe. */
    Uni<PermisoCatalogo> buscarPermiso(String permiso);

    /** Hace que el rol dé el permiso; no falla si ya lo daba. */
    Uni<Void> asignarPermisoARol(String rol, String permiso);

    /** Quita el permiso del rol; {@code false} si el rol no lo daba. */
    Uni<Boolean> quitarPermisoDeRol(String rol, String permiso);

    /** Crea la excepción o cambia su efecto si ya existía. */
    Uni<Void> guardarExcepcion(UUID miembroId, String permiso, EfectoPermiso efecto);

    /** Borra la excepción; {@code false} si no existía. */
    Uni<Boolean> eliminarExcepcion(UUID miembroId, String permiso);
}
