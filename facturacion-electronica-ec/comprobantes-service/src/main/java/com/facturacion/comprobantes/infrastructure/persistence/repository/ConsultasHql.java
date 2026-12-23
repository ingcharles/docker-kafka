package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.util.List;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;

/**
 * Consultas HQL con proyección a un objeto (record) en una sola ida a la base, sobre la sesión de Panache de la
 * transacción en curso. Las uniones se escriben como joins de entidad en la propia consulta, así que no hay carga
 * perezosa de asociaciones (ni consultas N+1). La página se corta en la base y el total sale de un {@code count} aparte.
 */
@ApplicationScoped
public class ConsultasHql {

    private static final String CONTAR = "select count(*) ";

    /** Filas de una consulta que proyecta con {@code select new}. */
    public <T> Uni<List<T>> listar(String hql, Class<T> tipo, Map<String, Object> parametros) {
        return Panache.getSession().chain(sesion -> {
            var consulta = sesion.createQuery(hql, tipo);
            parametros.forEach(consulta::setParameter);
            return consulta.getResultList();
        });
    }

    /** Una fila, o {@code null} si no hay. */
    public <T> Uni<T> buscar(String hql, Class<T> tipo, Map<String, Object> parametros) {
        return listar(hql, tipo, parametros).map(filas -> filas.isEmpty() ? null : filas.get(0));
    }

    /**
     * Una página de una consulta con {@code group by}: el total son los grupos distintos de {@code clave} (una expresión que
     * los identifica), no las filas de antes de agrupar. Si la primera página no se llena, el total es lo que trajo.
     */
    public <T> Uni<ResultadoPagina<T>> paginarAgrupado(String seleccion, String desde, String agrupar, String orden,
            String clave, Class<T> tipo, Map<String, Object> parametros, int page, int limit) {
        return Panache.getSession().chain(sesion -> {
            var consulta = sesion.createQuery(seleccion + desde + agrupar + orden, tipo).setFirstResult(page * limit)
                .setMaxResults(limit);
            parametros.forEach(consulta::setParameter);
            return consulta.getResultList().chain(filas -> {
                if (page == 0 && filas.size() < limit) {
                    return Uni.createFrom().item(new ResultadoPagina<>(filas, filas.size()));
                }
                var conteo = sesion.createQuery("select count(distinct " + clave + ")" + desde, Long.class);
                parametros.forEach(conteo::setParameter);
                return conteo.getSingleResult().map(total -> new ResultadoPagina<>(filas, total));
            });
        });
    }

    /**
     * Una página de {@code seleccion + desde + orden}. Si la primera página no se llena, el total es lo que trajo y no
     * se cuenta.
     */
    public <T> Uni<ResultadoPagina<T>> paginar(String seleccion, String desde, String orden, Class<T> tipo,
            Map<String, Object> parametros, int page, int limit) {
        return Panache.getSession().chain(sesion -> {
            var consulta = sesion.createQuery(seleccion + desde + orden, tipo).setFirstResult(page * limit).setMaxResults(limit);
            parametros.forEach(consulta::setParameter);
            return consulta.getResultList().chain(filas -> {
                if (page == 0 && filas.size() < limit) {
                    return Uni.createFrom().item(new ResultadoPagina<>(filas, filas.size()));
                }
                var conteo = sesion.createQuery(CONTAR + desde, Long.class);
                parametros.forEach(conteo::setParameter);
                return conteo.getSingleResult().map(total -> new ResultadoPagina<>(filas, total));
            });
        });
    }
}
