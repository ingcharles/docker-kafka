package com.facturacion.inventario.infrastructure.persistence.repository;

import java.util.List;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.inventario.domain.model.entity.IngresoStock;
import com.facturacion.inventario.domain.model.enums.EstadoIngresoStock;
import com.facturacion.inventario.domain.repository.IngresoStockRepository;
import com.facturacion.inventario.infrastructure.persistence.entity.IngresoStockEntity;
import com.facturacion.inventario.infrastructure.persistence.mapper.IngresoStockMapper;

@ApplicationScoped
public class IngresoStockRepositoryImpl implements IngresoStockRepository {

    private final IngresoStockPanacheRepository repository;
    private final IngresoStockMapper mapper;

    @Inject
    public IngresoStockRepositoryImpl(IngresoStockPanacheRepository repository, IngresoStockMapper mapper) {
        this.repository = repository;
        this.mapper = mapper;
    }

    @Override
    public Uni<IngresoStock> persist(IngresoStock ingreso) {
        return repository.persist(mapper.toEntity(ingreso)).map(mapper::toDomain);
    }

    @Override
    public Uni<List<IngresoStock>> findAplicadosByOrigen(UUID comprobanteOrigenId) {
        return buscarAplicados("comprobanteOrigenId = ?1 and estado = ?2", comprobanteOrigenId);
    }

    @Override
    public Uni<List<IngresoStock>> findAplicadosByComprobante(UUID comprobanteId) {
        return buscarAplicados("comprobanteId = ?1 and estado = ?2", comprobanteId);
    }

    @Override
    public Uni<Integer> marcarReversado(UUID id) {
        return repository.update("estado = ?1 where id = ?2 and estado = ?3",
            EstadoIngresoStock.REVERSADO.name(), id, EstadoIngresoStock.APLICADO.name());
    }

    private Uni<List<IngresoStock>> buscarAplicados(String consulta, UUID id) {
        return repository.find(consulta, id, EstadoIngresoStock.APLICADO.name()).<IngresoStockEntity>list()
            .map(entidades -> entidades.stream().map(mapper::toDomain).toList());
    }
}
