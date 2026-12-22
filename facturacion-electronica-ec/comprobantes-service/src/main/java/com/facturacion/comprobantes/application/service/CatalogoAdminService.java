package com.facturacion.comprobantes.application.service;

import java.time.LocalDate;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.repository.CatalogoRepository;

/**
 * Consulta y mantenimiento de los catálogos del SRI (formas de pago, impuestos y tarifas, tipos de identificación,
 * retenciones, sustento, tipos de comprobante, unidades de medida, ambiente, régimen RIMPE y estados de saga). Cada uno
 * es una tabla de este servicio: se siembran en las migraciones y se modifican con la API {@code /catalogos} sin
 * redesplegar (p. ej. cuando el SRI cambia una tarifa). Todos operan igual, así que se describen una vez en
 * {@link CatalogoDef}: aquí se valida el cuerpo contra esa descripción y el acceso a la tabla es del
 * {@link CatalogoRepository}. No hay caché: la siguiente emisión lee la tabla ya modificada.
 */
@ApplicationScoped
public class CatalogoAdminService {

    private final CatalogoRepository repositorio;

    @Inject
    public CatalogoAdminService(CatalogoRepository repositorio) {
        this.repositorio = repositorio;
    }

    /**
     * @param soloVigentes si es true: activo y vigente en {@code fecha} (hoy si es null)
     * @param activo        si no es null y no se piden solo vigentes: filtra por estado
     */
    @WithSession
    public Uni<PaginadoResponse<Map<String, Object>>> listar(CatalogoDef definicion, boolean soloVigentes, LocalDate fecha,
            Boolean activo, int page, int limit) {
        return repositorio.listar(definicion, soloVigentes, fecha, activo, page, limit)
            .map(pagina -> PaginadoResponse.of(pagina.items(), page, limit, pagina.total()));
    }

    /** Registra una fila nueva. 409 si ya existe una con la misma clave. Devuelve la fila tal como quedó. */
    @WithTransaction
    public Uni<Map<String, Object>> crear(CatalogoDef definicion, Map<String, Object> body) {
        return repositorio.crear(definicion, definicion.validar(body));
    }

    /** Cambia los datos de una fila existente (la clave no cambia). 404 si no existe. */
    @WithTransaction
    public Uni<Map<String, Object>> actualizar(CatalogoDef definicion, Map<String, Object> body) {
        return repositorio.actualizar(definicion, definicion.validar(body));
    }

    /** Activa o da de baja una fila (no se borra: el histórico la necesita). 404 si no existe. */
    @WithTransaction
    public Uni<Map<String, Object>> cambiarEstado(CatalogoDef definicion, Map<String, Object> body) {
        return repositorio.cambiarEstado(definicion, definicion.validarEstado(body));
    }
}
