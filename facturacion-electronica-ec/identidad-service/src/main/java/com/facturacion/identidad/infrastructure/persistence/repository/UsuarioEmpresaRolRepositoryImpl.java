package com.facturacion.identidad.infrastructure.persistence.repository;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.panache.common.Page;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ConsultaJpql;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;

import com.facturacion.identidad.domain.model.entity.UsuarioEmpresaRol;
import com.facturacion.identidad.domain.model.enums.Rol;
import com.facturacion.identidad.domain.repository.UsuarioEmpresaRolRepository;
import com.facturacion.identidad.infrastructure.persistence.entity.UsuarioEmpresaRolEntity;
import com.facturacion.identidad.infrastructure.persistence.mapper.UsuarioEmpresaRolMapper;

@ApplicationScoped
public class UsuarioEmpresaRolRepositoryImpl implements UsuarioEmpresaRolRepository {

    private static final String CAMPO_USUARIO = "usuarioId";
    private static final String CAMPO_RUC = "ruc";
    private static final String CAMPO_ROL = "rol";
    private static final String ORDEN_EMAIL = "email";
    private static final String ORDEN_NOMBRES = "nombres";
    private static final String USUARIO_EMAIL = "(select u.email from UsuarioEntity u where u.id = usuarioId)";
    private static final String USUARIO_NOMBRES = "(select u.nombres from UsuarioEntity u where u.id = usuarioId)";
    private static final String USUARIO_APELLIDOS = "(select u.apellidos from UsuarioEntity u where u.id = usuarioId)";

    private final UsuarioEmpresaRolPanacheRepository repository;
    private final UsuarioEmpresaRolMapper mapper;

    @Inject
    public UsuarioEmpresaRolRepositoryImpl(UsuarioEmpresaRolPanacheRepository repository,
            UsuarioEmpresaRolMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<UsuarioEmpresaRol> persist(UsuarioEmpresaRol domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<UsuarioEmpresaRol> update(UsuarioEmpresaRol domain) {
        return repository.<UsuarioEmpresaRolEntity>findById(domain.getId())
            .onItem().ifNotNull().transformToUni(entity -> {
                entity.rol = mapper.map(domain.getRol());
                entity.establecimiento = domain.getEstablecimiento();
                entity.puntoEmision = domain.getPuntoEmision();
                return Uni.createFrom().item(mapper.toDomain(entity));
            });
    }

    @Override
    public Uni<UsuarioEmpresaRol> findByUsuarioIdAndRuc(UUID usuarioId, String ruc) {
        return repository.find("usuarioId = ?1 and ruc = ?2", usuarioId, ruc)
            .<UsuarioEmpresaRolEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<List<UsuarioEmpresaRol>> findByUsuarioId(UUID usuarioId) {
        return repository.<UsuarioEmpresaRolEntity>find("usuarioId", usuarioId).list()
            .map(entities -> entities.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<List<UsuarioEmpresaRol>> findByRuc(String ruc) {
        return repository.<UsuarioEmpresaRolEntity>find("ruc", ruc).list()
            .map(entities -> entities.stream().map(mapper::toDomain).collect(Collectors.toList()));
    }

    @Override
    public Uni<ResultadoPagina<UsuarioEmpresaRol>> findPagedByUsuarioId(int page, int limit, UUID usuarioId,
            List<Orden> orden) {
        return paginar(page, limit, new ConsultaJpql().igual(CAMPO_USUARIO, usuarioId), orden);
    }

    @Override
    public Uni<ResultadoPagina<UsuarioEmpresaRol>> findPagedByRuc(int page, int limit, String ruc, String rol,
            String texto, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual(CAMPO_RUC, ruc)
            .igual(CAMPO_ROL, rol)
            .cualquieraContiene(List.of(USUARIO_EMAIL, USUARIO_NOMBRES, USUARIO_APELLIDOS), texto);
        List<Orden> ordenJpql = orden.stream().map(criterio -> new Orden(traducirCampo(criterio.campo()),
            criterio.ascendente())).collect(Collectors.toList());
        return paginar(page, limit, consulta, ordenJpql);
    }

    private static String traducirCampo(String campo) {
        if (ORDEN_EMAIL.equals(campo)) {
            return USUARIO_EMAIL;
        }
        return ORDEN_NOMBRES.equals(campo) ? USUARIO_NOMBRES : campo;
    }

    private Uni<ResultadoPagina<UsuarioEmpresaRol>> paginar(int page, int limit, ConsultaJpql consulta,
            List<Orden> orden) {
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<UsuarioEmpresaRolEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();
        return Uni.combine().all().unis(itemsUni, countUni).asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()), tuple.getItem2()));
    }

    @Override
    public Uni<Long> contarPorRucYRol(String ruc, Rol rol) {
        return repository.count("ruc = ?1 and rol = ?2", ruc, rol.name());
    }

    @Override
    public Uni<Void> delete(UsuarioEmpresaRol asociacion) {
        return repository.deleteById(asociacion.getId()).replaceWithVoid();
    }
}
