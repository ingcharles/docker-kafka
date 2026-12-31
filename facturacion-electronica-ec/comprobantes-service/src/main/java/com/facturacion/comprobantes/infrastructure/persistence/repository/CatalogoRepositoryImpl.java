package com.facturacion.comprobantes.infrastructure.persistence.repository;

import java.lang.reflect.Method;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import jakarta.enterprise.context.ApplicationScoped;

import io.quarkus.hibernate.reactive.panache.Panache;
import io.smallrye.mutiny.Uni;
import io.vertx.pgclient.PgException;
import org.hibernate.exception.ConstraintViolationException;
import org.hibernate.reactive.mutiny.Mutiny;

import com.facturacion.commons.error.ErrorComun;
import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef.Columna;
import com.facturacion.comprobantes.domain.catalogo.CatalogoDef.Tipo;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.domain.repository.CatalogoRepository;
import com.facturacion.comprobantes.infrastructure.persistence.entity.AmbienteEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.AnchoTicketEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.CatalogoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EstadoSagaEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EstadoComprobanteCatalogoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.TipoEstablecimientoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.TipoItemEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ColorInterfazEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.TipoMovimientoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EfectoPermisoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.AgrupacionReporteEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.FeriadoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.FormaPagoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ImpuestoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.ImpuestoRetencionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.RegimenRimpeEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EstadoPasoSagaEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.PasoSagaEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.PlanEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EstadoCorreoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.EstadoEnvioSriEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.RetencionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.SustentoTributarioEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.TarifaImpuestoEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.TipoComprobanteEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.TipoIdentificacionEntity;
import com.facturacion.comprobantes.infrastructure.persistence.entity.UnidadMedidaEntity;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Catálogos del SRI con Panache: cada uno tiene su entidad (y su tabla) y {@link CatalogoDef} dice qué columnas tiene.
 * Los nombres de entidad y de campo salen de esa descripción y de este registro, nunca del request, así que el HQL no
 * admite inyección. Una fila se lee y se escribe campo por campo (campos públicos de la entidad).
 */
@ApplicationScoped
public class CatalogoRepositoryImpl implements CatalogoRepository {

    /** SQLSTATE de Postgres: clave repetida, y los que indican un dato inválido del caller (NOT NULL, FK, CHECK). */
    private static final String SQLSTATE_UNICO = "23505";
    private static final Set<String> SQLSTATE_DATO_INVALIDO = Set.of("23502", "23503", "23514", "23P01");

    private static final Pattern GUION_BAJO = Pattern.compile("_([a-z])");
    private static final String PREFIJO_LECTOR = "get";
    private static final String PREFIJO_LECTOR_BOOLEANO = "is";
    private static final String PREFIJO_ESCRITOR = "set";
    private static final String ALIAS = "e";
    private static final String PARAMETRO_FECHA = "fecha";
    private static final String PARAMETRO_ACTIVO = "activo";
    private static final String PREFIJO_PARAMETRO_CLAVE = "clave";
    private static final String PARAMETRO_AHORA = "ahora";

    private static final Map<Catalogo, Class<? extends CatalogoEntity>> ENTIDADES = new EnumMap<>(Catalogo.class);

    static {
        ENTIDADES.put(Catalogo.FORMA_PAGO, FormaPagoEntity.class);
        ENTIDADES.put(Catalogo.IMPUESTO, ImpuestoEntity.class);
        ENTIDADES.put(Catalogo.TARIFA_IMPUESTO, TarifaImpuestoEntity.class);
        ENTIDADES.put(Catalogo.TIPO_IDENTIFICACION, TipoIdentificacionEntity.class);
        ENTIDADES.put(Catalogo.IMPUESTO_RETENCION, ImpuestoRetencionEntity.class);
        ENTIDADES.put(Catalogo.RETENCION, RetencionEntity.class);
        ENTIDADES.put(Catalogo.SUSTENTO_TRIBUTARIO, SustentoTributarioEntity.class);
        ENTIDADES.put(Catalogo.TIPO_COMPROBANTE, TipoComprobanteEntity.class);
        ENTIDADES.put(Catalogo.UNIDAD_MEDIDA, UnidadMedidaEntity.class);
        ENTIDADES.put(Catalogo.AMBIENTE, AmbienteEntity.class);
        ENTIDADES.put(Catalogo.REGIMEN_RIMPE, RegimenRimpeEntity.class);
        ENTIDADES.put(Catalogo.ESTADO_SAGA, EstadoSagaEntity.class);
        ENTIDADES.put(Catalogo.ESTADO_ENVIO_SRI, EstadoEnvioSriEntity.class);
        ENTIDADES.put(Catalogo.ESTADO_CORREO, EstadoCorreoEntity.class);
        ENTIDADES.put(Catalogo.PASO_SAGA, PasoSagaEntity.class);
        ENTIDADES.put(Catalogo.ESTADO_PASO_SAGA, EstadoPasoSagaEntity.class);
        ENTIDADES.put(Catalogo.ESTADO_COMPROBANTE, EstadoComprobanteCatalogoEntity.class);
        ENTIDADES.put(Catalogo.TIPO_ESTABLECIMIENTO, TipoEstablecimientoEntity.class);
        ENTIDADES.put(Catalogo.TIPO_ITEM, TipoItemEntity.class);
        ENTIDADES.put(Catalogo.FERIADO, FeriadoEntity.class);
        ENTIDADES.put(Catalogo.ANCHO_TICKET, AnchoTicketEntity.class);
        ENTIDADES.put(Catalogo.PLAN, PlanEntity.class);
        ENTIDADES.put(Catalogo.COLOR_INTERFAZ, ColorInterfazEntity.class);
        ENTIDADES.put(Catalogo.TIPO_MOVIMIENTO, TipoMovimientoEntity.class);
        ENTIDADES.put(Catalogo.EFECTO_PERMISO, EfectoPermisoEntity.class);
        ENTIDADES.put(Catalogo.AGRUPACION_REPORTE, AgrupacionReporteEntity.class);
    }

    @Override
    public Uni<ResultadoPagina<Map<String, Object>>> listar(CatalogoDef definicion, boolean soloVigentes, LocalDate fecha,
            Boolean activo, int page, int limit) {
        Class<? extends CatalogoEntity> entidad = obtenerEntidad(definicion);
        StringBuilder desde = new StringBuilder(" from ").append(entidad.getSimpleName()).append(' ').append(ALIAS);
        Map<String, Object> parametros = new LinkedHashMap<>();
        if (soloVigentes) {
            desde.append(" where e.activo = true");
            if (definicion.tieneVigencia()) {
                desde.append(" and e.vigenteDesde <= :").append(PARAMETRO_FECHA)
                    .append(" and (e.vigenteHasta is null or e.vigenteHasta >= :").append(PARAMETRO_FECHA).append(')');
                parametros.put(PARAMETRO_FECHA, fecha == null ? FechasSri.obtenerHoy() : fecha);
            }
        } else if (activo != null) {
            desde.append(" where e.activo = :").append(PARAMETRO_ACTIVO);
            parametros.put(PARAMETRO_ACTIVO, activo);
        }
        String orden = " order by " + definicion.listarClaves().stream().map(clave -> ALIAS + '.' + obtenerCampo(clave))
            .collect(Collectors.joining(", "));
        return Panache.getSession().chain(sesion -> {
            Mutiny.SelectionQuery<? extends CatalogoEntity> consulta = sesion
                .createQuery("select e" + desde + orden, entidad).setFirstResult(page * limit).setMaxResults(limit);
            parametros.forEach(consulta::setParameter);
            return consulta.getResultList().chain(filas -> contarTotal(sesion, desde.toString(), parametros, filas.size(), page,
                limit).map(total -> new ResultadoPagina<>(filas.stream().map(fila -> convertirAMapa(definicion, fila)).toList(),
                    total)));
        });
    }

    @Override
    public Uni<Boolean> existeVigente(CatalogoDef definicion, Map<String, String> criterios) {
        StringBuilder hql = new StringBuilder("select count(*) from ").append(obtenerEntidad(definicion).getSimpleName())
            .append(' ').append(ALIAS).append(" where e.activo = true");
        Map<String, Object> parametros = new LinkedHashMap<>();
        if (definicion.tieneVigencia()) {
            hql.append(" and e.vigenteDesde <= :").append(PARAMETRO_FECHA)
                .append(" and (e.vigenteHasta is null or e.vigenteHasta >= :").append(PARAMETRO_FECHA).append(')');
            parametros.put(PARAMETRO_FECHA, FechasSri.obtenerHoy());
        }
        int posicion = 0;
        for (Columna columna : definicion.columnas().stream().filter(columna -> criterios.containsKey(columna.nombre())).toList()) {
            String parametro = PREFIJO_PARAMETRO_CLAVE + posicion++;
            hql.append(" and e.").append(obtenerCampo(columna)).append(" = :").append(parametro);
            parametros.put(parametro, criterios.get(columna.nombre()));
        }
        return Panache.getSession().chain(sesion -> {
            Mutiny.SelectionQuery<Long> consulta = sesion.createQuery(hql.toString(), Long.class);
            parametros.forEach(consulta::setParameter);
            return consulta.getSingleResult().map(total -> total > 0);
        });
    }

    @Override
    public Uni<Map<String, Object>> crear(CatalogoDef definicion, Map<String, Object> valores) {
        CatalogoEntity fila = instanciar(obtenerEntidad(definicion));
        fila.id = UuidV7.generar();
        fila.actualizadoEn = Instant.now();
        for (Columna columna : definicion.columnas()) {
            asignar(fila, columna, valores.get(columna.nombre()));
        }
        return Panache.getSession()
            .chain(sesion -> sesion.persist(fila).chain(sesion::flush))
            .replaceWith(() -> convertirAMapa(definicion, fila))
            .onFailure().transform(error -> traducirCreacion(error, definicion, valores));
    }

    @Override
    public Uni<Map<String, Object>> actualizar(CatalogoDef definicion, Map<String, Object> valores) {
        return buscarPorClave(definicion, valores).chain(fila -> {
            for (Columna columna : definicion.columnas().stream().filter(columna -> !columna.clave()).toList()) {
                asignar(fila, columna, valores.get(columna.nombre()));
            }
            return guardarCambios(definicion, fila);
        });
    }

    @Override
    public Uni<Void> quitarPredeterminado(CatalogoDef definicion, Map<String, Object> grupo) {
        StringBuilder hql = new StringBuilder("update ").append(obtenerEntidad(definicion).getSimpleName()).append(' ').append(ALIAS)
            .append(" set e.predeterminado = false, e.actualizadoEn = :").append(PARAMETRO_AHORA).append(" where e.predeterminado = true");
        Map<String, Object> parametros = new LinkedHashMap<>();
        parametros.put(PARAMETRO_AHORA, Instant.now());
        for (Columna columna : definicion.columnas().stream().filter(columna -> grupo.containsKey(columna.nombre())).toList()) {
            String parametro = PREFIJO_PARAMETRO_CLAVE + parametros.size();
            hql.append(" and e.").append(obtenerCampo(columna)).append(" = :").append(parametro);
            parametros.put(parametro, grupo.get(columna.nombre()));
        }
        return Panache.getSession().chain(sesion -> {
            Mutiny.MutationQuery consulta = sesion.createMutationQuery(hql.toString());
            parametros.forEach(consulta::setParameter);
            return consulta.executeUpdate();
        }).replaceWithVoid();
    }

    @Override
    public Uni<Map<String, Object>> cambiarEstado(CatalogoDef definicion, Map<String, Object> valores) {
        return buscarPorClave(definicion, valores).chain(fila -> {
            fila.activo = (Boolean) valores.get(CatalogoDef.COL_ACTIVO);
            return guardarCambios(definicion, fila);
        });
    }

    private static Uni<Long> contarTotal(Mutiny.Session sesion, String desde, Map<String, Object> parametros, int traidas,
            int page, int limit) {
        if (page == 0 && traidas < limit) {
            return Uni.createFrom().item((long) traidas);
        }
        Mutiny.SelectionQuery<Long> conteo = sesion.createQuery("select count(*)" + desde, Long.class);
        parametros.forEach(conteo::setParameter);
        return conteo.getSingleResult();
    }

    private static Uni<CatalogoEntity> buscarPorClave(CatalogoDef definicion, Map<String, Object> valores) {
        Class<? extends CatalogoEntity> entidad = obtenerEntidad(definicion);
        List<Columna> claves = definicion.listarClaves();
        StringBuilder hql = new StringBuilder("select e from ").append(entidad.getSimpleName()).append(" e where ");
        Map<String, Object> parametros = new LinkedHashMap<>();
        for (int posicion = 0; posicion < claves.size(); posicion++) {
            Columna clave = claves.get(posicion);
            String parametro = PREFIJO_PARAMETRO_CLAVE + posicion;
            hql.append(posicion > 0 ? " and e." : "e.").append(obtenerCampo(clave)).append(" = :").append(parametro);
            parametros.put(parametro, convertirValor(clave, valores.get(clave.nombre())));
        }
        return Panache.getSession().chain(sesion -> {
            Mutiny.SelectionQuery<? extends CatalogoEntity> consulta = sesion.createQuery(hql.toString(), entidad);
            parametros.forEach(consulta::setParameter);
            return consulta.getResultList().map(filas -> {
                if (filas.isEmpty()) {
                    throw new NoEncontradoException(CodigoError.FILA_DE_CATALOGO_NO_ENCONTRADA, definicion.nombre(),
                        describirClave(definicion, valores));
                }
                return (CatalogoEntity) filas.get(0);
            });
        });
    }

    private static Uni<Map<String, Object>> guardarCambios(CatalogoDef definicion, CatalogoEntity fila) {
        fila.actualizadoEn = Instant.now();
        return Panache.getSession().chain(Mutiny.Session::flush)
            .replaceWith(() -> convertirAMapa(definicion, fila))
            .onFailure().transform(CatalogoRepositoryImpl::traducir);
    }

    private static Class<? extends CatalogoEntity> obtenerEntidad(CatalogoDef definicion) {
        return ENTIDADES.get(definicion.catalogo());
    }

    private static CatalogoEntity instanciar(Class<? extends CatalogoEntity> entidad) {
        try {
            return entidad.getDeclaredConstructor().newInstance();
        } catch (ReflectiveOperationException excepcion) {
            throw new ErrorInternoException(excepcion, ErrorComun.ERROR_INTERNO);
        }
    }

    /** {@code vigente_desde} -> {@code vigenteDesde}: el campo de la entidad que guarda esa columna. */
    private static String obtenerCampo(Columna columna) {
        Matcher letras = GUION_BAJO.matcher(columna.nombre());
        return letras.replaceAll(letra -> letra.group(1).toUpperCase());
    }

    /**
     * Panache vuelve privados los campos públicos de una entidad al compilar y genera sus accesores; por eso la fila se
     * lee y se escribe con {@code getX}/{@code isX} y {@code setX}.
     */
    private static Method buscarLector(Class<?> entidad, Columna columna) {
        String sufijo = capitalizar(obtenerCampo(columna));
        return Stream.of(PREFIJO_LECTOR, PREFIJO_LECTOR_BOOLEANO).map(prefijo -> buscarMetodo(entidad, prefijo + sufijo, 0))
            .flatMap(Optional::stream).findFirst().orElseThrow(() -> new ErrorInternoException(ErrorComun.ERROR_INTERNO));
    }

    private static Method buscarEscritor(Class<?> entidad, Columna columna) {
        return buscarMetodo(entidad, PREFIJO_ESCRITOR + capitalizar(obtenerCampo(columna)), 1)
            .orElseThrow(() -> new ErrorInternoException(ErrorComun.ERROR_INTERNO));
    }

    private static Optional<Method> buscarMetodo(Class<?> entidad, String nombre, int parametros) {
        return Arrays.stream(entidad.getMethods())
            .filter(metodo -> metodo.getName().equals(nombre) && metodo.getParameterCount() == parametros).findFirst();
    }

    private static String capitalizar(String campo) {
        return Character.toUpperCase(campo.charAt(0)) + campo.substring(1);
    }

    private static void asignar(CatalogoEntity fila, Columna columna, Object valor) {
        try {
            buscarEscritor(fila.getClass(), columna).invoke(fila, convertirValor(columna, valor));
        } catch (ReflectiveOperationException excepcion) {
            throw new ErrorInternoException(excepcion, ErrorComun.ERROR_INTERNO);
        }
    }

    /** Del valor del request (texto para decimales y fechas) al tipo del campo de la entidad. */
    private static Object convertirValor(Columna columna, Object valor) {
        if (valor == null) {
            return null;
        }
        return switch (columna.tipo()) {
            case DECIMAL -> new BigDecimal((String) valor);
            case FECHA -> LocalDate.parse((String) valor);
            default -> valor;
        };
    }

    private static Map<String, Object> convertirAMapa(CatalogoDef definicion, CatalogoEntity fila) {
        Map<String, Object> mapa = new LinkedHashMap<>();
        for (Columna columna : definicion.columnas()) {
            try {
                Object valor = buscarLector(fila.getClass(), columna).invoke(fila);
                mapa.put(columna.nombre(), convertirATexto(columna, valor));
            } catch (ReflectiveOperationException excepcion) {
                throw new ErrorInternoException(excepcion, ErrorComun.ERROR_INTERNO);
            }
        }
        return mapa;
    }

    private static Object convertirATexto(Columna columna, Object valor) {
        if (valor == null || Tipo.BOOLEANO.equals(columna.tipo()) || Tipo.TEXTO.equals(columna.tipo())) {
            return valor;
        }
        return valor instanceof BigDecimal decimal ? decimal.toPlainString() : valor.toString();
    }

    private static String describirClave(CatalogoDef definicion, Map<String, Object> valores) {
        return definicion.listarClaves().stream().map(columna -> columna.nombre() + "=" + valores.get(columna.nombre()))
            .collect(Collectors.joining(", ", "(", ")"));
    }

    private static Throwable traducirCreacion(Throwable error, CatalogoDef definicion, Map<String, Object> valores) {
        if (SQLSTATE_UNICO.equals(buscarEstadoSql(error))) {
            return new ConflictoException(CodigoError.FILA_DE_CATALOGO_EXISTENTE, definicion.nombre(),
                describirClave(definicion, valores));
        }
        return traducir(error);
    }

    /** Violaciones de FK/CHECK/NOT NULL son un error del caller (400), no del servidor. */
    private static Throwable traducir(Throwable error) {
        String estado = buscarEstadoSql(error);
        if (estado != null && SQLSTATE_DATO_INVALIDO.contains(estado)) {
            return new ErrorNegocioException(CodigoError.DATO_RECHAZADO_POR_BASE_DE_DATOS, error.getMessage());
        }
        return error;
    }

    /** El SQLSTATE de la falla de la base, esté donde esté en la cadena de causas. */
    private static String buscarEstadoSql(Throwable error) {
        for (Throwable causa = error; causa != null; causa = causa.getCause()) {
            if (causa instanceof ConstraintViolationException violacion && violacion.getSQLState() != null) {
                return violacion.getSQLState();
            }
            if (causa instanceof PgException pg && pg.getSqlState() != null) {
                return pg.getSqlState();
            }
            if (causa.getCause() == causa) {
                break;
            }
        }
        return null;
    }
}
