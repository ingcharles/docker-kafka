package com.facturacion.comprobantes.infrastructure.persistence.repository;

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
import com.facturacion.comprobantes.domain.model.entity.Cliente;
import com.facturacion.comprobantes.domain.model.vo.FiltroClientes;
import com.facturacion.comprobantes.domain.repository.ClienteRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ClienteEntity;
import com.facturacion.comprobantes.infrastructure.persistence.mapper.ClienteMapper;

@ApplicationScoped
public class ClienteRepositoryImpl implements ClienteRepository {

    private static final List<String> CAMPOS_TEXTO = List.of("razonSocial", "identificacion", "correo");

    private final ClientePanacheRepository repository;
    private final ClienteMapper mapper;

    @Inject
    public ClienteRepositoryImpl(ClientePanacheRepository repository, ClienteMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<Cliente> persist(Cliente domain) {
        return repository.persist(mapper.toEntity(domain)).map(mapper::toDomain);
    }

    @Override
    public Uni<Cliente> update(Cliente domain) {
        return repository.<ClienteEntity>findById(domain.getId())
            .onItem().ifNotNull().transformToUni(entity -> {
                entity.tipoIdentificacion = domain.getTipoIdentificacion();
                entity.razonSocial = domain.getRazonSocial();
                entity.correo = domain.getCorreo();
                entity.direccion = domain.getDireccion();
                entity.telefono = domain.getTelefono();
                entity.activo = domain.isActivo();
                entity.actualizadoEn = domain.getActualizadoEn();
                return Uni.createFrom().item(mapper.toDomain(entity));
            });
    }

    @Override
    public Uni<Cliente> findById(UUID id) {
        return repository.<ClienteEntity>findById(id)
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<Cliente> findByEmpresaYIdentificacion(String empresaRuc, String identificacion) {
        return repository.find("empresaRuc = ?1 and identificacion = ?2", empresaRuc, identificacion)
            .<ClienteEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<ResultadoPagina<Cliente>> findPaged(int page, int limit, FiltroClientes filtro, List<Orden> orden) {
        ConsultaJpql consulta = new ConsultaJpql()
            .igual("empresaRuc", filtro.empresaRuc())
            .igual("tipoIdentificacion", filtro.tipoIdentificacion())
            .igual("activo", filtro.activo())
            .cualquieraContiene(CAMPOS_TEXTO, filtro.texto());
        var panacheQuery = repository.find(consulta.consulta(orden), consulta.parametros()).page(Page.of(page, limit));
        Uni<List<ClienteEntity>> itemsUni = panacheQuery.list();
        Uni<Long> countUni = panacheQuery.count();

        return Uni.combine().all().unis(itemsUni, countUni)
            .asTuple()
            .map(tuple -> new ResultadoPagina<>(
                tuple.getItem1().stream().map(mapper::toDomain).collect(Collectors.toList()),
                tuple.getItem2()));
    }
}
