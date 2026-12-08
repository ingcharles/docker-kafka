package com.facturacion.comprobantes.application.service;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.pgclient.PgPool;
import io.vertx.mutiny.sqlclient.Row;
import io.vertx.mutiny.sqlclient.RowSet;
import io.vertx.mutiny.sqlclient.Tuple;
import io.vertx.pgclient.PgException;

import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.PaginadorSql;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef.Columna;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef.Tipo;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Consulta y mantenimiento de los catálogos del SRI (formas de pago, impuestos y tarifas, tipos de identificación,
 * retenciones, sustento). Son tablas de este servicio: se siembran con la ficha técnica en la migración V14 y se
 * modifican con la API {@code /catalogos} sin redesplegar (p. ej. cuando el SRI cambia una tarifa).
 * <p>
 * Todos los catálogos tienen la misma forma de operación, así que en vez de una entidad + recurso REST por
 * catálogo se describen una vez en {@link CatalogoDef} y aquí se tratan de forma genérica. Todo el SQL se arma a
 * partir de esa descripción (nombres de tabla y columna salen de {@code CatalogoDef.TODOS}, nunca del request, así
 * que no hay inyección). No hay caché: la siguiente emisión lee la tabla
 * ya modificada (ver {@code CatalogoSriRepositoryImpl}).
 */
@ApplicationScoped
public class CatalogoAdminService {

    /** SQLSTATE de Postgres que indican un dato inválido del caller (FK, NOT NULL, CHECK), no un fallo del servidor. */
    private static final String SQLSTATE_UNICO = "23505";
    private static final String SQLSTATE_NOT_NULL = "23502";
    private static final String SQLSTATE_FOREIGN_KEY = "23503";
    private static final String SQLSTATE_CHECK = "23514";
    private static final String SQLSTATE_EXCLUSION = "23P01";
    private static final Set<String> SQLSTATE_DATO_INVALIDO =
        Set.of(SQLSTATE_NOT_NULL, SQLSTATE_FOREIGN_KEY, SQLSTATE_CHECK, SQLSTATE_EXCLUSION);

    private final PgPool pool;

    @Inject
    public CatalogoAdminService(PgPool pool) {
        this.pool = pool;
    }

    /**
     * @param soloVigentes si es true: activo y vigente en {@code fecha} (hoy si es null)
     * @param activo        si no es null y no se piden solo vigentes: filtra por estado
     */
    public Uni<PaginadoResponse<Map<String, Object>>> listar(CatalogoDef definicion, boolean soloVigentes, LocalDate fecha,
            Boolean activo, int page, int limit) {
        StringBuilder sql = new StringBuilder("select ").append(construirColumnasSelect(definicion))
            .append(PaginadorSql.SELECT_TOTAL).append(" from ")
            .append(definicion.nombre());
        Tuple parametros = Tuple.tuple();
        if (soloVigentes) {
            sql.append(" where activo = true");
            if (definicion.tieneVigencia()) {
                sql.append(" and vigente_desde <= $1::text::date and (vigente_hasta is null or vigente_hasta >= $1::text::date)");
                parametros.addString((fecha == null ? FechasSri.obtenerHoy() : fecha).toString());
            }
        }
        if (!soloVigentes && activo != null) {
            sql.append(activo ? " where activo = true" : " where activo = false");
        }
        sql.append(" order by ").append(definicion.listarClaves().stream().map(Columna::nombre).collect(Collectors.joining(", ")));
        sql.append(PaginadorSql.armarLimite(parametros.size() + 1));
        parametros.addInteger(limit);
        parametros.addInteger(PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(sql.toString()).execute(parametros).map(filas -> {
            List<Map<String, Object>> resultado = new ArrayList<>();
            long total = 0;
            for (Row fila : filas) {
                total = fila.getLong(PaginadorSql.COLUMNA_TOTAL);
                resultado.add(convertirAMapa(definicion, fila));
            }
            return PaginadoResponse.of(resultado, page, limit, total);
        });
    }

    /** Registra una fila nueva. 409 si ya existe una con la misma clave. Devuelve la fila tal como quedó. */
    public Uni<Map<String, Object>> crear(CatalogoDef definicion, Map<String, Object> body) {
        Map<String, Object> valores = definicion.validar(body);
        Tuple parametros = Tuple.tuple();
        for (Columna columna : definicion.columnas()) {
            agregarParametro(parametros, columna, valores);
        }
        return pool.preparedQuery(armarInsertSql(definicion)).execute(parametros)
            .map(filas -> convertirAMapa(definicion, filas.iterator().next()))
            .onFailure(PgException.class).transform(error -> traducirCreacion(error, definicion, valores));
    }

    /** Cambia los datos de una fila existente (la clave no cambia). 404 si no existe. */
    public Uni<Map<String, Object>> actualizar(CatalogoDef definicion, Map<String, Object> body) {
        Map<String, Object> valores = definicion.validar(body);
        Tuple parametros = Tuple.tuple();
        for (Columna columna : definicion.columnas().stream().filter(columna -> !columna.clave()).toList()) {
            agregarParametro(parametros, columna, valores);
        }
        for (Columna columna : definicion.listarClaves()) {
            agregarParametro(parametros, columna, valores);
        }
        return pool.preparedQuery(armarUpdateSql(definicion)).execute(parametros)
            .onFailure(PgException.class).transform(CatalogoAdminService::traducir)
            .map(filas -> obtenerFilaOFallar(definicion, filas, valores));
    }

    /** Activa o da de baja una fila (no se borra: el histórico la necesita). 404 si no existe. */
    public Uni<Map<String, Object>> cambiarEstado(CatalogoDef definicion, Map<String, Object> body) {
        Map<String, Object> valores = definicion.validarEstado(body);
        Tuple parametros = Tuple.tuple().addBoolean((Boolean) valores.get(CatalogoDef.COL_ACTIVO));
        for (Columna columna : definicion.listarClaves()) {
            agregarParametro(parametros, columna, valores);
        }
        return pool.preparedQuery(armarEstadoSql(definicion)).execute(parametros)
            .map(filas -> obtenerFilaOFallar(definicion, filas, valores));
    }

    private static void agregarParametro(Tuple parametros, Columna columna, Map<String, Object> valores) {
        Object valor = valores.get(columna.nombre());
        if (Tipo.BOOLEANO.equals(columna.tipo())) {
            parametros.addBoolean((Boolean) valor);
        } else {
            parametros.addString((String) valor);
        }
    }

    private static Map<String, Object> obtenerFilaOFallar(CatalogoDef definicion, RowSet<Row> filas,
            Map<String, Object> valores) {
        if (!filas.iterator().hasNext()) {
            throw new NoEncontradoException(CodigoError.FILA_DE_CATALOGO_NO_ENCONTRADA, definicion.nombre(),
                describirClave(definicion, valores));
        }
        return convertirAMapa(definicion, filas.iterator().next());
    }

    private static String describirClave(CatalogoDef definicion, Map<String, Object> valores) {
        return definicion.listarClaves().stream().map(columna -> columna.nombre() + "=" + valores.get(columna.nombre()))
            .collect(Collectors.joining(", ", "(", ")"));
    }

    /** Placeholder {@code $n} de una columna; DECIMAL y FECHA viajan como texto y se convierten en SQL. */
    private static String armarMarcador(int posicion, Columna columna) {
        return "$" + posicion + switch (columna.tipo()) {
            case DECIMAL -> "::text::numeric";
            case FECHA -> "::text::date";
            default -> "";
        };
    }

    /**
     * Insert de una fila. Los DECIMAL y FECHA viajan como texto (body JSON): el parámetro se declara {@code ::text} y
     * de ahí se convierte. Con un simple {@code $n::numeric} el cliente de Postgres esperaría un tipo numérico y
     * rechazaría el String. Estático y sin estado para poder probar el SQL generado.
     */
    static String armarInsertSql(CatalogoDef definicion) {
        List<Columna> columnas = definicion.columnas();
        String insertCols = columnas.stream().map(Columna::nombre).collect(Collectors.joining(", "));
        StringBuilder marcadores = new StringBuilder();
        for (int indice = 0; indice < columnas.size(); indice++) {
            if (indice > 0) {
                marcadores.append(", ");
            }
            marcadores.append(armarMarcador(indice + 1, columnas.get(indice)));
        }
        return "insert into " + definicion.nombre() + " (" + insertCols + ") values (" + marcadores + ")"
            + " returning " + construirColumnasSelect(definicion);
    }

    /** Update por clave: primero las columnas no clave (en orden), después las claves del where. */
    static String armarUpdateSql(CatalogoDef definicion) {
        List<Columna> datos = definicion.columnas().stream().filter(columna -> !columna.clave()).toList();
        StringBuilder asignaciones = new StringBuilder();
        int posicion = 1;
        for (Columna columna : datos) {
            asignaciones.append(columna.nombre()).append(" = ").append(armarMarcador(posicion++, columna)).append(", ");
        }
        return "update " + definicion.nombre() + " set " + asignaciones + "actualizado_en = now()"
            + armarWhereClaves(definicion, posicion) + " returning " + construirColumnasSelect(definicion);
    }

    /** Cambia solo {@code activo} ($1); las claves del where empiezan en $2. */
    static String armarEstadoSql(CatalogoDef definicion) {
        return "update " + definicion.nombre() + " set activo = $1, actualizado_en = now()"
            + armarWhereClaves(definicion, 2) + " returning " + construirColumnasSelect(definicion);
    }

    private static String armarWhereClaves(CatalogoDef definicion, int primeraPosicion) {
        StringBuilder where = new StringBuilder(" where ");
        int posicion = primeraPosicion;
        for (Columna clave : definicion.listarClaves()) {
            if (posicion > primeraPosicion) {
                where.append(" and ");
            }
            where.append(clave.nombre()).append(" = ").append(armarMarcador(posicion++, clave));
        }
        return where.toString();
    }

    private static String construirColumnasSelect(CatalogoDef definicion) {
        return definicion.columnas().stream().map(columna -> switch (columna.tipo()) {
            case DECIMAL, FECHA -> columna.nombre() + "::text as " + columna.nombre();
            default -> columna.nombre();
        }).collect(Collectors.joining(", "));
    }

    private static Map<String, Object> convertirAMapa(CatalogoDef definicion, Row fila) {
        Map<String, Object> mapa = new LinkedHashMap<>();
        for (Columna columna : definicion.columnas()) {
            mapa.put(columna.nombre(), Tipo.BOOLEANO.equals(columna.tipo()) ? fila.getBoolean(columna.nombre()) : fila.getString(columna.nombre()));
        }
        return mapa;
    }

    private static Throwable traducirCreacion(Throwable error, CatalogoDef definicion, Map<String, Object> valores) {
        if (error instanceof PgException pg && SQLSTATE_UNICO.equals(pg.getSqlState())) {
            return new ConflictoException(CodigoError.FILA_DE_CATALOGO_EXISTENTE, definicion.nombre(),
                describirClave(definicion, valores));
        }
        return traducir(error);
    }

    /** Violaciones de FK/CHECK/NOT NULL son un error del caller (400), no del servidor. */
    private static Throwable traducir(Throwable error) {
        if (error instanceof PgException pg && pg.getSqlState() != null
            && SQLSTATE_DATO_INVALIDO.contains(pg.getSqlState())) {
            return new ErrorNegocioException(CodigoError.DATO_RECHAZADO_POR_BASE_DE_DATOS, pg.getErrorMessage());
        }
        return error;
    }
}
