package com.facturacion.comprobantes.domain.repository;

import java.time.LocalDate;
import java.util.Map;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;

/**
 * Lectura y mantenimiento de las tablas de catálogo descritas por {@link CatalogoDef}. Cada fila viaja como un mapa
 * {@code columna -> valor} con los valores ya normalizados (texto, decimales y fechas como texto, booleanos como
 * {@code Boolean}). Las filas no se borran: se dan de baja.
 */
public interface CatalogoRepository {

    /**
     * @param soloVigentes si es true: filas activas y vigentes en {@code fecha} (hoy si es null)
     * @param activo       si no es null y no se piden solo vigentes: filtra por estado
     */
    Uni<ResultadoPagina<Map<String, Object>>> listar(CatalogoDef definicion, boolean soloVigentes, LocalDate fecha,
            Boolean activo, int page, int limit);

    /** Si hay una fila activa y vigente hoy cuyas columnas valen lo que dicen los criterios. */
    Uni<Boolean> existeVigente(CatalogoDef definicion, Map<String, String> criterios);

    /** Registra una fila nueva; falla con conflicto si ya existe una con la misma clave. Devuelve la fila como quedó. */
    Uni<Map<String, Object>> crear(CatalogoDef definicion, Map<String, Object> valores);

    /** Cambia los datos de una fila existente (la clave no cambia); falla si no existe. */
    Uni<Map<String, Object>> actualizar(CatalogoDef definicion, Map<String, Object> valores);

    /** Deja de ser predeterminada la fila que lo fuera entre las que cumplen el grupo (todas si viene vacío). */
    Uni<Void> quitarPredeterminado(CatalogoDef definicion, Map<String, Object> grupo);

    /** Activa o da de baja una fila; falla si no existe. */
    Uni<Map<String, Object>> cambiarEstado(CatalogoDef definicion, Map<String, Object> valores);
}
