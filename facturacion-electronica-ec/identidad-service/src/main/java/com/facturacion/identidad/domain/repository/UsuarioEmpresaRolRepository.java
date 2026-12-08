package com.facturacion.identidad.domain.repository;

import java.util.List;
import java.util.UUID;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.Rol;

public interface UsuarioEmpresaRolRepository {

    Uni<UsuarioEmpresaRol> persist(UsuarioEmpresaRol asociacion);

    Uni<UsuarioEmpresaRol> update(UsuarioEmpresaRol asociacion);

    Uni<UsuarioEmpresaRol> findByUsuarioIdAndRuc(UUID usuarioId, String ruc);

    Uni<List<UsuarioEmpresaRol>> findByUsuarioId(UUID usuarioId);

    /** Todos los usuarios asociados a un ruc — miembros de esa empresa. */
    Uni<List<UsuarioEmpresaRol>> findByRuc(String ruc);

    /** Una página de las empresas del usuario; el orden y el corte los hace la base. */
    Uni<ResultadoPagina<UsuarioEmpresaRol>> findPagedByUsuarioId(int page, int limit, UUID usuarioId, List<Orden> orden);

    /**
     * Una página de los miembros de un ruc. {@code texto} busca en el correo, los nombres y los apellidos del usuario;
     * {@code rol} filtra por rol. El orden admite los campos del miembro y {@code email} y {@code nombres} del usuario.
     */
    Uni<ResultadoPagina<UsuarioEmpresaRol>> findPagedByRuc(int page, int limit, String ruc, String rol, String texto,
            List<Orden> orden);

    /** Cuántos usuarios tienen ese rol en ese ruc — usado para no dejar una empresa sin ningún ADMIN. */
    Uni<Long> contarPorRucYRol(String ruc, Rol rol);

    Uni<Void> delete(UsuarioEmpresaRol asociacion);
}
