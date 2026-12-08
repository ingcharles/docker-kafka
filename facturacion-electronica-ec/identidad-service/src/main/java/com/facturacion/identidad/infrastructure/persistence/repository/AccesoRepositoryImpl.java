package com.facturacion.identidad.infrastructure.persistence.repository;

import java.util.Arrays;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.StreamSupport;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;
import io.vertx.mutiny.sqlclient.Pool;
import io.vertx.mutiny.sqlclient.Row;
import io.vertx.mutiny.sqlclient.RowSet;
import io.vertx.mutiny.sqlclient.SqlConnection;
import io.vertx.mutiny.sqlclient.Tuple;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadorSql;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.valueobject.ExcepcionPermiso;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.model.valueobject.PermisoCatalogo;
import com.facturacion.identidad.domain.model.valueobject.PermisoDeRol;
import com.facturacion.identidad.domain.model.valueobject.RolCatalogo;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.CatalogoMenuRepository;

/**
 * Consultas y cambios sobre el catálogo de accesos; el cliente SQL evita una entidad por cada tabla del catálogo. Las
 * páginas se cortan en la base ({@code limit/offset}, total con {@code count(*) over ()}), nunca en memoria. Los campos
 * de orden llegan ya validados por el servicio contra una lista blanca y aquí se traducen a columnas fijas.
 */
@ApplicationScoped
public class AccesoRepositoryImpl implements AccesoRepository, CatalogoMenuRepository {

    private static final String PERMISOS_DE_ROLES = "SELECT DISTINCT permiso FROM rol_permiso WHERE rol = ANY($1)";
    private static final String EXCEPCIONES_DE_MIEMBRO = "SELECT permiso, efecto FROM usuario_empresa_rol_permiso WHERE usuario_empresa_rol_id = $1";
    private static final String OPCIONES_MENU = """
        SELECT o.modulo, m.etiqueta AS etiqueta_modulo, m.orden AS orden_modulo, m.icono AS icono_modulo, o.ruta, o.etiqueta,
               o.orden, o.permiso, o.icono
        FROM opcion_menu o JOIN modulo m ON m.codigo = o.modulo
        ORDER BY m.orden, o.orden
        """;

    private static final String ROLES = "SELECT r.codigo, r.descripcion, r.sistema, "
        + "(SELECT count(*) FROM rol_permiso rp WHERE rp.rol = r.codigo) AS permisos" + PaginadorSql.SELECT_TOTAL
        + " FROM rol r";
    private static final String PERMISOS = "SELECT p.codigo, p.modulo, p.accion, p.descripcion" + PaginadorSql.SELECT_TOTAL
        + " FROM permiso p WHERE ($1::text IS NULL OR p.modulo = $1)"
        + " AND ($2::text IS NULL OR p.codigo ILIKE $2 OR p.descripcion ILIKE $2)";
    private static final String PERMISOS_DE_UN_ROL = "SELECT p.codigo AS permiso, p.modulo, p.accion, p.descripcion, "
        + "(rp.id IS NOT NULL) AS asignado" + PaginadorSql.SELECT_TOTAL
        + " FROM permiso p LEFT JOIN rol_permiso rp ON rp.permiso = p.codigo AND rp.rol = $1"
        + " WHERE ($2::boolean IS NULL OR (rp.id IS NOT NULL) = $2)";
    private static final String EXCEPCIONES = "SELECT e.permiso, p.descripcion, e.efecto" + PaginadorSql.SELECT_TOTAL
        + " FROM usuario_empresa_rol_permiso e JOIN permiso p ON p.codigo = e.permiso WHERE e.usuario_empresa_rol_id = $1";

    private static final String EXISTE_ROL = "SELECT 1 FROM rol WHERE codigo = $1";
    private static final String BUSCAR_PERMISO = "SELECT codigo, modulo, accion, descripcion FROM permiso WHERE codigo = $1";
    private static final String ASIGNAR_PERMISO_A_ROL =
        "INSERT INTO rol_permiso (id, rol, permiso) VALUES ($1, $2, $3) ON CONFLICT (rol, permiso) DO NOTHING";
    private static final String QUITAR_PERMISO_DE_ROL = "DELETE FROM rol_permiso WHERE rol = $1 AND permiso = $2 RETURNING id";
    private static final String GUARDAR_EXCEPCION = "INSERT INTO usuario_empresa_rol_permiso (id, usuario_empresa_rol_id, permiso, efecto) "
        + "VALUES ($1, $2, $3, $4) ON CONFLICT (usuario_empresa_rol_id, permiso) DO UPDATE SET efecto = EXCLUDED.efecto";
    private static final String ELIMINAR_EXCEPCION = "DELETE FROM usuario_empresa_rol_permiso WHERE usuario_empresa_rol_id = $1 AND permiso = $2 RETURNING id";

    private static final Map<String, String> ORDEN_ROLES = Map.of("codigo", "r.codigo", "descripcion", "r.descripcion",
        "permisos", "permisos");
    private static final Map<String, String> ORDEN_PERMISOS = Map.of("codigo", "p.codigo", "modulo", "p.modulo",
        "accion", "p.accion", "descripcion", "p.descripcion");
    private static final Map<String, String> ORDEN_PERMISOS_DE_ROL = Map.of("permiso", "p.codigo", "modulo", "p.modulo",
        "accion", "p.accion", "asignado", "asignado");
    private static final Map<String, String> ORDEN_EXCEPCIONES = Map.of("permiso", "e.permiso", "efecto", "e.efecto");
    private static final String DESEMPATE_ROLES = "r.codigo";
    private static final String DESEMPATE_PERMISOS = "p.codigo";
    private static final String DESEMPATE_EXCEPCIONES = "e.permiso";

    private static final String MODULOS = "SELECT m.codigo, m.etiqueta, m.orden, m.icono, "
        + "(SELECT count(*) FROM opcion_menu o WHERE o.modulo = m.codigo) AS opciones" + PaginadorSql.SELECT_TOTAL
        + " FROM modulo m WHERE ($1::text IS NULL OR m.codigo ILIKE $1 OR m.etiqueta ILIKE $1)";
    private static final String BUSCAR_MODULO = "SELECT m.codigo, m.etiqueta, m.orden, m.icono, "
        + "(SELECT count(*) FROM opcion_menu o WHERE o.modulo = m.codigo) AS opciones FROM modulo m WHERE m.codigo = $1";
    private static final String CREAR_MODULO = "INSERT INTO modulo (codigo, etiqueta, orden, icono) VALUES ($1, $2, $3, $4)";
    private static final String CREAR_PERMISOS_DE_MODULO = "INSERT INTO permiso (codigo, modulo, accion, descripcion) "
        + "SELECT $1::text || ':' || a.accion, $1::text, a.accion, a.descripcion || $2::text "
        + "FROM (VALUES ('access', 'Entrar al módulo '), ('read', 'Consultar en '), "
        + "('write', 'Crear, cambiar o borrar en ')) AS a(accion, descripcion)";
    private static final String ACTUALIZAR_MODULO =
        "UPDATE modulo SET etiqueta = $2, orden = $3, icono = $4 WHERE codigo = $1 RETURNING codigo";
    private static final String PERMISOS_DE_MODULO = "(SELECT codigo FROM permiso WHERE modulo = $1)";
    private static final String BORRAR_EXCEPCIONES_DE_MODULO =
        "DELETE FROM usuario_empresa_rol_permiso WHERE permiso IN " + PERMISOS_DE_MODULO;
    private static final String BORRAR_PERMISOS_DE_ROLES_DE_MODULO = "DELETE FROM rol_permiso WHERE permiso IN " + PERMISOS_DE_MODULO;
    private static final String BORRAR_PERMISOS_DE_MODULO = "DELETE FROM permiso WHERE modulo = $1";
    private static final String BORRAR_MODULO = "DELETE FROM modulo WHERE codigo = $1";

    private static final String OPCIONES = "SELECT o.modulo, o.ruta, o.etiqueta, o.orden, o.permiso, o.icono"
        + PaginadorSql.SELECT_TOTAL + " FROM opcion_menu o WHERE o.modulo = $1";
    private static final String BUSCAR_OPCION =
        "SELECT modulo, ruta, etiqueta, orden, permiso, icono FROM opcion_menu WHERE modulo = $1 AND ruta = $2";
    private static final String CREAR_OPCION =
        "INSERT INTO opcion_menu (id, modulo, ruta, etiqueta, orden, permiso, icono) VALUES ($1, $2, $3, $4, $5, $6, $7)";
    private static final String ACTUALIZAR_OPCION = "UPDATE opcion_menu SET etiqueta = $3, orden = $4, permiso = $5, icono = $6 "
        + "WHERE modulo = $1 AND ruta = $2 RETURNING id";
    private static final String BORRAR_OPCION = "DELETE FROM opcion_menu WHERE modulo = $1 AND ruta = $2 RETURNING id";
    private static final String EXISTE_PERMISO = "SELECT 1 FROM permiso WHERE codigo = $1";

    private static final Map<String, String> ORDEN_MODULOS = Map.of("codigo", "m.codigo", "etiqueta", "m.etiqueta",
        "orden", "m.orden", "opciones", "opciones");
    private static final Map<String, String> ORDEN_OPCIONES = Map.of("ruta", "o.ruta", "etiqueta", "o.etiqueta",
        "orden", "o.orden", "permiso", "o.permiso");
    private static final String DESEMPATE_MODULOS = "m.codigo";
    private static final String DESEMPATE_OPCIONES = "o.ruta";

    private static final String COLUMNA_PERMISO = "permiso";
    private static final String COLUMNA_EFECTO = "efecto";
    private static final String COLUMNA_MODULO = "modulo";
    private static final String COLUMNA_ACCION = "accion";
    private static final String COLUMNA_ETIQUETA = "etiqueta";
    private static final String COLUMNA_DESCRIPCION = "descripcion";
    private static final String COLUMNA_ORDEN = "orden";
    private static final String COMODIN_LIKE = "%";
    private static final String ESCAPE_LIKE = "\\";

    private final Pool pool;

    @Inject
    public AccesoRepositoryImpl(Pool pool) {
        this.pool = pool;
    }

    @Override
    public Uni<Set<String>> listarPermisosDeRoles(Collection<String> roles) {
        return pool.preparedQuery(PERMISOS_DE_ROLES).execute(Tuple.of(roles.toArray(String[]::new)))
            .map(filas -> {
                Set<String> permisos = new TreeSet<>();
                filas.forEach(fila -> permisos.add(fila.getString(COLUMNA_PERMISO)));
                return permisos;
            });
    }

    @Override
    public Uni<Map<String, EfectoPermiso>> listarExcepcionesDeMiembro(UUID miembroId) {
        return pool.preparedQuery(EXCEPCIONES_DE_MIEMBRO).execute(Tuple.of(miembroId))
            .map(filas -> {
                Map<String, EfectoPermiso> excepciones = new LinkedHashMap<>();
                filas.forEach(fila -> excepciones.put(fila.getString(COLUMNA_PERMISO),
                    EfectoPermiso.valueOf(fila.getString(COLUMNA_EFECTO))));
                return excepciones;
            });
    }

    @Override
    public Uni<List<OpcionMenu>> listarOpcionesMenu() {
        return pool.query(OPCIONES_MENU).execute().map(this::convertirOpciones);
    }

    @Override
    public Uni<ResultadoPagina<RolCatalogo>> listarRoles(int page, int limit, List<Orden> orden) {
        String sql = ROLES + armarOrden(orden, ORDEN_ROLES, DESEMPATE_ROLES) + PaginadorSql.armarLimite(1);
        return pool.preparedQuery(sql).execute(Tuple.of(limit, PaginadorSql.calcularDesplazamiento(page, limit)))
            .map(filas -> convertirPagina(filas, fila -> new RolCatalogo(fila.getString("codigo"),
                fila.getString(COLUMNA_DESCRIPCION), fila.getBoolean("sistema"), fila.getLong("permisos"))));
    }

    @Override
    public Uni<ResultadoPagina<PermisoCatalogo>> listarPermisos(int page, int limit, String modulo, String texto,
            List<Orden> orden) {
        String sql = PERMISOS + armarOrden(orden, ORDEN_PERMISOS, DESEMPATE_PERMISOS) + PaginadorSql.armarLimite(3);
        Tuple parametros = Tuple.of(vacioANulo(modulo), armarPatron(texto), limit,
            PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(sql).execute(parametros)
            .map(filas -> convertirPagina(filas, fila -> new PermisoCatalogo(fila.getString("codigo"),
                fila.getString(COLUMNA_MODULO), fila.getString(COLUMNA_ACCION), fila.getString(COLUMNA_DESCRIPCION))));
    }

    @Override
    public Uni<ResultadoPagina<PermisoDeRol>> listarPermisosDeRol(int page, int limit, String rol, Boolean asignado,
            List<Orden> orden) {
        String sql = PERMISOS_DE_UN_ROL + armarOrden(orden, ORDEN_PERMISOS_DE_ROL, DESEMPATE_PERMISOS)
            + PaginadorSql.armarLimite(3);
        Tuple parametros = Tuple.of(rol, asignado, limit, PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(sql).execute(parametros)
            .map(filas -> convertirPagina(filas, fila -> new PermisoDeRol(fila.getString(COLUMNA_PERMISO),
                fila.getString(COLUMNA_MODULO), fila.getString(COLUMNA_ACCION), fila.getString(COLUMNA_DESCRIPCION),
                fila.getBoolean("asignado"))));
    }

    @Override
    public Uni<ResultadoPagina<ExcepcionPermiso>> listarExcepciones(int page, int limit, UUID miembroId, List<Orden> orden) {
        String sql = EXCEPCIONES + armarOrden(orden, ORDEN_EXCEPCIONES, DESEMPATE_EXCEPCIONES) + PaginadorSql.armarLimite(2);
        Tuple parametros = Tuple.of(miembroId, limit, PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(sql).execute(parametros)
            .map(filas -> convertirPagina(filas, fila -> new ExcepcionPermiso(fila.getString(COLUMNA_PERMISO),
                fila.getString(COLUMNA_DESCRIPCION), EfectoPermiso.valueOf(fila.getString(COLUMNA_EFECTO)))));
    }

    @Override
    public Uni<Boolean> existeRol(String rol) {
        return pool.preparedQuery(EXISTE_ROL).execute(Tuple.of(rol)).map(filas -> filas.iterator().hasNext());
    }

    @Override
    public Uni<PermisoCatalogo> buscarPermiso(String permiso) {
        return pool.preparedQuery(BUSCAR_PERMISO).execute(Tuple.of(permiso)).map(filas -> {
            if (!filas.iterator().hasNext()) {
                return null;
            }
            Row fila = filas.iterator().next();
            return new PermisoCatalogo(fila.getString("codigo"), fila.getString(COLUMNA_MODULO), fila.getString(COLUMNA_ACCION),
                fila.getString(COLUMNA_DESCRIPCION));
        });
    }

    @Override
    public Uni<Void> asignarPermisoARol(String rol, String permiso) {
        return pool.preparedQuery(ASIGNAR_PERMISO_A_ROL).execute(Tuple.of(UuidV7.generar(), rol, permiso))
            .replaceWithVoid();
    }

    @Override
    public Uni<Boolean> quitarPermisoDeRol(String rol, String permiso) {
        return pool.preparedQuery(QUITAR_PERMISO_DE_ROL).execute(Tuple.of(rol, permiso))
            .map(filas -> filas.iterator().hasNext());
    }

    @Override
    public Uni<Void> guardarExcepcion(UUID miembroId, String permiso, EfectoPermiso efecto) {
        return pool.preparedQuery(GUARDAR_EXCEPCION).execute(Tuple.of(UuidV7.generar(), miembroId, permiso, efecto.name()))
            .replaceWithVoid();
    }

    @Override
    public Uni<Boolean> eliminarExcepcion(UUID miembroId, String permiso) {
        return pool.preparedQuery(ELIMINAR_EXCEPCION).execute(Tuple.of(miembroId, permiso))
            .map(filas -> filas.iterator().hasNext());
    }

    @Override
    public Uni<ResultadoPagina<ModuloCatalogo>> listarModulos(int page, int limit, String texto, List<Orden> orden) {
        String sql = MODULOS + armarOrden(orden, ORDEN_MODULOS, DESEMPATE_MODULOS) + PaginadorSql.armarLimite(2);
        Tuple parametros = Tuple.of(armarPatron(texto), limit, PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(sql).execute(parametros).map(filas -> convertirPagina(filas, AccesoRepositoryImpl::convertirModulo));
    }

    @Override
    public Uni<ModuloCatalogo> buscarModulo(String codigo) {
        return pool.preparedQuery(BUSCAR_MODULO).execute(Tuple.of(codigo))
            .map(filas -> filas.iterator().hasNext() ? convertirModulo(filas.iterator().next()) : null);
    }

    @Override
    public Uni<Void> crearModulo(String codigo, String etiqueta, int orden, String icono) {
        return pool.withTransaction(conexion -> conexion.preparedQuery(CREAR_MODULO)
            .execute(Tuple.of(codigo, etiqueta, orden, vacioANulo(icono)))
            .chain(() -> conexion.preparedQuery(CREAR_PERMISOS_DE_MODULO).execute(Tuple.of(codigo, etiqueta))))
            .replaceWithVoid();
    }

    @Override
    public Uni<Boolean> actualizarModulo(String codigo, String etiqueta, int orden, String icono) {
        return pool.preparedQuery(ACTUALIZAR_MODULO).execute(Tuple.of(codigo, etiqueta, orden, vacioANulo(icono)))
            .map(filas -> filas.iterator().hasNext());
    }

    @Override
    public Uni<Void> eliminarModulo(String codigo) {
        return pool.withTransaction(conexion -> ejecutarBorrados(conexion, codigo)).replaceWithVoid();
    }

    @Override
    public Uni<ResultadoPagina<OpcionCatalogo>> listarOpciones(int page, int limit, String modulo, List<Orden> orden) {
        String sql = OPCIONES + armarOrden(orden, ORDEN_OPCIONES, DESEMPATE_OPCIONES) + PaginadorSql.armarLimite(2);
        Tuple parametros = Tuple.of(modulo, limit, PaginadorSql.calcularDesplazamiento(page, limit));
        return pool.preparedQuery(sql).execute(parametros).map(filas -> convertirPagina(filas, AccesoRepositoryImpl::convertirOpcion));
    }

    @Override
    public Uni<OpcionCatalogo> buscarOpcion(String modulo, String ruta) {
        return pool.preparedQuery(BUSCAR_OPCION).execute(Tuple.of(modulo, ruta))
            .map(filas -> filas.iterator().hasNext() ? convertirOpcion(filas.iterator().next()) : null);
    }

    @Override
    public Uni<Void> crearOpcion(OpcionCatalogo opcion) {
        return pool.preparedQuery(CREAR_OPCION).execute(Tuple.from(Arrays.asList(UuidV7.generar(), opcion.modulo(), opcion.ruta(),
            opcion.etiqueta(), opcion.orden(), opcion.permiso(), vacioANulo(opcion.icono())))).replaceWithVoid();
    }

    @Override
    public Uni<Boolean> actualizarOpcion(OpcionCatalogo opcion) {
        return pool.preparedQuery(ACTUALIZAR_OPCION).execute(Tuple.of(opcion.modulo(), opcion.ruta(), opcion.etiqueta(),
            opcion.orden(), opcion.permiso(), vacioANulo(opcion.icono()))).map(filas -> filas.iterator().hasNext());
    }

    @Override
    public Uni<Boolean> eliminarOpcion(String modulo, String ruta) {
        return pool.preparedQuery(BORRAR_OPCION).execute(Tuple.of(modulo, ruta)).map(filas -> filas.iterator().hasNext());
    }

    @Override
    public Uni<Boolean> existePermiso(String permiso) {
        return pool.preparedQuery(EXISTE_PERMISO).execute(Tuple.of(permiso)).map(filas -> filas.iterator().hasNext());
    }

    private static Uni<?> ejecutarBorrados(SqlConnection conexion, String codigo) {
        Tuple parametro = Tuple.of(codigo);
        return conexion.preparedQuery(BORRAR_EXCEPCIONES_DE_MODULO).execute(parametro)
            .chain(() -> conexion.preparedQuery(BORRAR_PERMISOS_DE_ROLES_DE_MODULO).execute(parametro))
            .chain(() -> conexion.preparedQuery(BORRAR_PERMISOS_DE_MODULO).execute(parametro))
            .chain(() -> conexion.preparedQuery(BORRAR_MODULO).execute(parametro));
    }

    private static ModuloCatalogo convertirModulo(Row fila) {
        return new ModuloCatalogo(fila.getString("codigo"), fila.getString(COLUMNA_ETIQUETA), fila.getInteger(COLUMNA_ORDEN),
            fila.getString("icono"), fila.getLong("opciones"));
    }

    private static OpcionCatalogo convertirOpcion(Row fila) {
        return new OpcionCatalogo(fila.getString(COLUMNA_MODULO), fila.getString("ruta"), fila.getString(COLUMNA_ETIQUETA),
            fila.getInteger(COLUMNA_ORDEN), fila.getString(COLUMNA_PERMISO), fila.getString("icono"));
    }

    private List<OpcionMenu> convertirOpciones(RowSet<Row> filas) {
        return StreamSupport.stream(filas.spliterator(), false)
            .map(fila -> new OpcionMenu(fila.getString(COLUMNA_MODULO), fila.getString("etiqueta_modulo"),
                fila.getInteger("orden_modulo"), fila.getString("icono_modulo"), fila.getString("ruta"),
                fila.getString(COLUMNA_ETIQUETA), fila.getInteger(COLUMNA_ORDEN), fila.getString(COLUMNA_PERMISO),
                fila.getString("icono")))
            .toList();
    }

    private static <T> ResultadoPagina<T> convertirPagina(RowSet<Row> filas, Function<Row, T> convertir) {
        List<Row> lista = StreamSupport.stream(filas.spliterator(), false).collect(Collectors.toList());
        long total = lista.isEmpty() ? 0 : lista.get(0).getLong(PaginadorSql.COLUMNA_TOTAL);
        return new ResultadoPagina<>(lista.stream().map(convertir).toList(), total);
    }

    /** Traduce los campos validados a columnas fijas y siempre cierra con una columna única para que el orden sea estable. */
    private static String armarOrden(List<Orden> orden, Map<String, String> columnas, String desempate) {
        String criterios = orden.stream()
            .filter(criterio -> columnas.containsKey(criterio.campo()))
            .map(criterio -> columnas.get(criterio.campo()) + (criterio.ascendente() ? " ASC" : " DESC"))
            .collect(Collectors.joining(", "));
        return " ORDER BY " + (criterios.isEmpty() ? "" : criterios + ", ") + desempate;
    }

    private static String vacioANulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    /** {@code %texto%} con los comodines del propio texto escapados para que se busquen tal cual. */
    private static String armarPatron(String texto) {
        String limpio = vacioANulo(texto);
        if (limpio == null) {
            return null;
        }
        String escapado = limpio.replace(ESCAPE_LIKE, ESCAPE_LIKE + ESCAPE_LIKE).replace(COMODIN_LIKE, ESCAPE_LIKE + COMODIN_LIKE)
            .replace("_", ESCAPE_LIKE + "_");
        return COMODIN_LIKE + escapado + COMODIN_LIKE;
    }
}
