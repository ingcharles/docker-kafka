package com.facturacion.comprobantes.application.service;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef.Columna;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef.Referencia;
import com.facturacion.comprobantes.domain.repository.CatalogoRepository;
import com.facturacion.comprobantes.shared.error.CodigoError;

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
        Map<String, Object> valores = definicion.validar(body);
        return exigirReferencias(definicion, valores).chain(() -> cederPredeterminado(definicion, valores))
            .chain(() -> repositorio.crear(definicion, valores));
    }

    /** Cambia los datos de una fila existente (la clave no cambia). 404 si no existe. */
    @WithTransaction
    public Uni<Map<String, Object>> actualizar(CatalogoDef definicion, Map<String, Object> body) {
        Map<String, Object> valores = definicion.validar(body);
        return exigirReferencias(definicion, valores).chain(() -> cederPredeterminado(definicion, valores))
            .chain(() -> repositorio.actualizar(definicion, valores));
    }

    /** Activa o da de baja una fila (no se borra: el histórico la necesita). 404 si no existe. */
    @WithTransaction
    public Uni<Map<String, Object>> cambiarEstado(CatalogoDef definicion, Map<String, Object> body) {
        return repositorio.cambiarEstado(definicion, definicion.validarEstado(body));
    }

    /** Solo una fila es la predeterminada: al marcar otra, la anterior deja de serlo en la misma transacción. */
    private Uni<Void> cederPredeterminado(CatalogoDef definicion, Map<String, Object> valores) {
        return Boolean.TRUE.equals(valores.get(CatalogoDef.COL_PREDETERMINADO))
            ? repositorio.quitarPredeterminado(definicion, definicion.armarGrupoPredeterminado(valores))
            : Uni.createFrom().voidItem();
    }

    /** Un valor que apunta a otro catálogo tiene que ser hoy una de sus filas activas y vigentes. */
    private Uni<Void> exigirReferencias(CatalogoDef definicion, Map<String, Object> valores) {
        Uni<Void> comprobacion = Uni.createFrom().voidItem();
        for (Columna columna : definicion.columnas()) {
            Referencia referencia = columna.referencia();
            Object valor = valores.get(columna.nombre());
            if (referencia != null && valor != null) {
                comprobacion = comprobacion.chain(() -> exigirFilaVigente(columna, referencia, valor.toString()));
            }
        }
        return comprobacion;
    }

    private Uni<Void> exigirFilaVigente(Columna columna, Referencia referencia, String valor) {
        Map<String, String> criterios = new LinkedHashMap<>(referencia.filtro());
        criterios.put(referencia.columnaValor(), valor);
        String catalogo = referencia.catalogo().nombre();
        return repositorio.existeVigente(CatalogoDef.buscar(catalogo).orElseThrow(), criterios).invoke(existe -> {
            if (!existe) {
                throw new ErrorNegocioException(CodigoError.CATALOGO_REFERENCIA_NO_VIGENTE, valor, columna.nombre(), catalogo);
            }
        }).replaceWithVoid();
    }
}
