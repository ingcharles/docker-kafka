package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.time.Duration;
import java.util.Optional;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.hibernate.reactive.mutiny.Mutiny;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.limite.Limite;
import com.facturacion.commons.limite.LimitadorDeUso;
import com.facturacion.commons.limite.OperacionLimitada;
import com.facturacion.commons.limite.ResolutorDeLimites;
import com.facturacion.comprobantes.infrastructure.persistence.entity.LimiteConfiguracionEntity;

/**
 * Lee el límite de {@code limite_configuracion}. Se lee en cada petición limitada: un cambio en la tabla rige de
 * inmediato en todas las réplicas. La fila de la empresa va antes que la general.
 */
@ApplicationScoped
public class ResolutorDeLimitesPanache implements ResolutorDeLimites {

    private static final String BUSCAR = """
        select c from LimiteConfiguracionEntity c
        where c.operacion = :operacion and c.ruc in (:ruc, :general)
        order by case when c.ruc = :general then 1 else 0 end
        """;
    private static final String PARAMETRO_OPERACION = "operacion";
    private static final String PARAMETRO_RUC = "ruc";
    private static final String PARAMETRO_GENERAL = "general";
    private static final int UNA_FILA = 1;

    private final Mutiny.SessionFactory fabrica;

    @Inject
    public ResolutorDeLimitesPanache(Mutiny.SessionFactory fabrica) {
        this.fabrica = fabrica;
    }

    @Override
    public Uni<Optional<Limite>> resolver(OperacionLimitada operacion, String ruc) {
        String empresa = ruc == null ? LimitadorDeUso.CUALQUIER_EMPRESA : ruc;
        return fabrica.withSession(sesion -> sesion.createSelectionQuery(BUSCAR, LimiteConfiguracionEntity.class)
                .setParameter(PARAMETRO_OPERACION, operacion.nombre())
                .setParameter(PARAMETRO_RUC, empresa)
                .setParameter(PARAMETRO_GENERAL, LimitadorDeUso.CUALQUIER_EMPRESA)
                .setMaxResults(UNA_FILA)
                .getResultList())
            .map(filas -> filas.stream().findFirst().map(fila -> new Limite(fila.maximoUsuario, fila.maximoEmpresa,
                Duration.ofSeconds(fila.ventanaSegundos))));
    }
}
