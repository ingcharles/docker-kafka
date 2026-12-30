package com.facturacion.identidad.infrastructure.persistence.repository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.identidad.domain.model.entity.SegundoFactor;
import com.facturacion.identidad.domain.repository.SegundoFactorRepository;
import com.facturacion.identidad.infrastructure.persistence.entity.UsuarioCodigoRecuperacionEntity;
import com.facturacion.identidad.infrastructure.persistence.entity.UsuarioSegundoFactorEntity;
import com.facturacion.identidad.infrastructure.persistence.mapper.SegundoFactorMapper;

@ApplicationScoped
public class SegundoFactorRepositoryImpl implements SegundoFactorRepository {

    private static final String ROLES_QUE_LO_EXIGEN = "exigeSegundoFactor = true and ("
        + "codigo in (select m.rol from UsuarioEmpresaRolEntity m where m.usuarioId = ?1) "
        + "or codigo in (select p.rol from UsuarioRolPlataformaEntity p where p.usuarioId = ?1))";

    private final UsuarioSegundoFactorPanacheRepository factores;
    private final UsuarioCodigoRecuperacionPanacheRepository codigos;
    private final RolPanacheRepository roles;
    private final SegundoFactorMapper mapper;

    @Inject
    public SegundoFactorRepositoryImpl(UsuarioSegundoFactorPanacheRepository factores,
            UsuarioCodigoRecuperacionPanacheRepository codigos, RolPanacheRepository roles, SegundoFactorMapper mapper) {
        this.factores = factores;
        this.codigos = codigos;
        this.roles = roles;
        this.mapper = mapper;
    }

    @Override
    public Uni<SegundoFactor> findByUsuarioId(UUID usuarioId) {
        return factores.find("usuarioId", usuarioId).<UsuarioSegundoFactorEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<SegundoFactor> findByDesafio(String huella, Instant ahora) {
        return factores.find("desafioHuella = ?1 and desafioVenceEn > ?2", huella, ahora)
            .<UsuarioSegundoFactorEntity>firstResult()
            .map(entity -> entity == null ? null : mapper.toDomain(entity));
    }

    @Override
    public Uni<SegundoFactor> guardar(SegundoFactor segundoFactor) {
        return factores.findById(segundoFactor.getId())
            .chain(existente -> {
                if (existente == null) {
                    return factores.persist(mapper.toEntity(segundoFactor));
                }
                mapper.copiar(segundoFactor, existente);
                return Uni.createFrom().item(existente);
            })
            .map(mapper::toDomain);
    }

    @Override
    public Uni<Integer> cerrarDesafio(UUID id, String huella, Long ultimoPaso, Instant ahora) {
        return factores.update("activo = true, ultimoPaso = ?1, desafioHuella = null, desafioVenceEn = null, "
            + "actualizadoEn = ?2 where id = ?3 and desafioHuella = ?4", ultimoPaso, ahora, id, huella);
    }

    @Override
    public Uni<Void> reemplazarCodigos(UUID usuarioId, List<String> huellas, Instant ahora) {
        List<UsuarioCodigoRecuperacionEntity> nuevos = huellas.stream().map(huella -> {
            UsuarioCodigoRecuperacionEntity entity = new UsuarioCodigoRecuperacionEntity();
            entity.id = UuidV7.generar();
            entity.usuarioId = usuarioId;
            entity.huella = huella;
            entity.creadoEn = ahora;
            return entity;
        }).toList();
        return codigos.delete("usuarioId", usuarioId).chain(() -> codigos.persist(nuevos));
    }

    @Override
    public Uni<Integer> consumirCodigo(UUID usuarioId, String huella, Instant ahora) {
        return codigos.update("usadoEn = ?1 where usuarioId = ?2 and huella = ?3 and usadoEn is null", ahora, usuarioId, huella);
    }

    @Override
    public Uni<Boolean> exigidoPorSusRoles(UUID usuarioId) {
        return roles.count(ROLES_QUE_LO_EXIGEN, usuarioId).map(cantidad -> cantidad > 0);
    }
}
