package com.facturacion.identidad.infrastructure.persistence.repository;

import java.util.Collection;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.identidad.domain.model.enums.EfectoPermiso;
import com.facturacion.identidad.domain.model.valueobject.ExcepcionPermiso;
import com.facturacion.identidad.domain.model.valueobject.ModuloCatalogo;
import com.facturacion.identidad.domain.model.valueobject.OpcionMenu;
import com.facturacion.identidad.domain.model.valueobject.PermisoCatalogo;
import com.facturacion.identidad.domain.model.valueobject.PermisoDeRol;
import com.facturacion.identidad.domain.model.valueobject.RolCatalogo;
import com.facturacion.identidad.domain.repository.AccesoRepository;
import com.facturacion.identidad.domain.repository.CatalogoMenuRepository;
import com.facturacion.identidad.infrastructure.persistence.entity.ExcepcionPermisoEntity;
import com.facturacion.identidad.infrastructure.persistence.entity.ModuloEntity;
import com.facturacion.identidad.infrastructure.persistence.entity.OpcionMenuEntity;
import com.facturacion.identidad.infrastructure.persistence.entity.PermisoEntity;
import com.facturacion.identidad.infrastructure.persistence.entity.RolPermisoEntity;

/**
 * Consultas y cambios sobre el catálogo de accesos con Panache. Los listados proyectan a un record en una sola consulta
 * (los códigos se unen con joins de entidad, sin asociaciones perezosas, así que no hay N+1) y la página se corta en la
 * base. Los campos de orden llegan ya validados por el servicio contra una lista blanca y aquí se traducen a rutas fijas.
 */
@ApplicationScoped
public class AccesoRepositoryImpl implements AccesoRepository, CatalogoMenuRepository {

    private static final String PARAMETRO_ROLES = "roles";
    private static final String PARAMETRO_ASIGNABLE = "asignable";
    private static final String PARAMETRO_MODULO = "modulo";
    private static final String PARAMETRO_TEXTO = "texto";
    private static final String PARAMETRO_ROL = "rol";
    private static final String PARAMETRO_MIEMBRO = "miembroId";

    private static final String PERMISOS_DE_ROLES =
        "select distinct rp.permiso from RolPermisoEntity rp where rp.rol in :" + PARAMETRO_ROLES;

    private static final String CUENTA_PERMISOS_DEL_ROL = "(select count(rp) from RolPermisoEntity rp where rp.rol = r.codigo)";
    private static final String SELECCION_ROLES = "select new " + RolCatalogo.class.getName()
        + "(r.codigo, r.nombre, r.descripcion, r.sistema, r.asignable, " + CUENTA_PERMISOS_DEL_ROL + ") ";
    private static final String DESDE_ROLES = " from RolEntity r";
    private static final String FILTRO_ASIGNABLE = " where r.asignable = :" + PARAMETRO_ASIGNABLE;

    private static final String SELECCION_PERMISOS = "select new " + PermisoCatalogo.class.getName()
        + "(p.codigo, p.modulo, p.accion, p.descripcion) ";
    private static final String DESDE_PERMISOS = " from PermisoEntity p";
    private static final String FILTRO_PERMISO_MODULO = "p.modulo = :" + PARAMETRO_MODULO;
    private static final String FILTRO_PERMISO_TEXTO =
        "(lower(p.codigo) like :" + PARAMETRO_TEXTO + " or lower(p.descripcion) like :" + PARAMETRO_TEXTO + ")";

    private static final String ASIGNADO = "case when rp.id is not null then true else false end";
    private static final String SELECCION_PERMISOS_DE_ROL = "select new " + PermisoDeRol.class.getName()
        + "(p.codigo, p.modulo, p.accion, p.descripcion, " + ASIGNADO + ") ";
    private static final String DESDE_PERMISOS_DE_ROL =
        " from PermisoEntity p left join RolPermisoEntity rp on rp.permiso = p.codigo and rp.rol = :" + PARAMETRO_ROL;
    private static final String SOLO_ASIGNADOS = " where rp.id is not null";
    private static final String SOLO_NO_ASIGNADOS = " where rp.id is null";

    private static final String SELECCION_EXCEPCIONES = "select new " + ExcepcionPermiso.class.getName()
        + "(e.permiso, p.descripcion, e.efecto) ";
    private static final String DESDE_EXCEPCIONES = " from ExcepcionPermisoEntity e join PermisoEntity p on p.codigo = e.permiso"
        + " where e.miembroId = :" + PARAMETRO_MIEMBRO;

    private static final String CUENTA_OPCIONES_DEL_MODULO = "(select count(oc) from OpcionMenuEntity oc where oc.modulo = m.codigo)";
    private static final String SELECCION_MODULOS = "select new " + ModuloCatalogo.class.getName()
        + "(m.codigo, m.etiqueta, m.orden, m.icono, " + CUENTA_OPCIONES_DEL_MODULO + ") ";
    private static final String DESDE_MODULOS = " from ModuloEntity m";
    private static final String FILTRO_MODULO_TEXTO =
        " where (lower(m.codigo) like :" + PARAMETRO_TEXTO + " or lower(m.etiqueta) like :" + PARAMETRO_TEXTO + ")";
    private static final String FILTRO_MODULO_CODIGO = " where m.codigo = :" + PARAMETRO_MODULO;

    private static final String CUENTA_HIJOS = "(select count(h) from OpcionMenuEntity h where h.padreId = o.id)";
    private static final String SELECCION_OPCIONES = "select new " + OpcionMenu.class.getName()
        + "(o.codigo, p.codigo, o.modulo, o.ruta, o.etiqueta, o.orden, o.permiso, o.icono, " + CUENTA_HIJOS + ") ";
    private static final String DESDE_OPCIONES = " from OpcionMenuEntity o left join OpcionMenuEntity p on p.id = o.padreId";
    private static final String ORDEN_ARBOL = " order by o.orden, o.codigo";
    private static final String PARAMETRO_CON_EMPRESA = "conEmpresa";
    private static final String FILTRO_REQUIERE_EMPRESA =
        " where (o.requiereEmpresa = false or :" + PARAMETRO_CON_EMPRESA + " = true)";
    private static final String PARAMETRO_PADRE = "padre";
    private static final String PARAMETRO_CODIGO = "codigo";
    private static final String PARAMETRO_RUTA = "ruta";
    private static final String FILTRO_OPCION_PADRE = "p.codigo = :" + PARAMETRO_PADRE;
    private static final String FILTRO_OPCION_MODULO = "o.modulo = :" + PARAMETRO_MODULO;
    private static final String FILTRO_OPCION_TEXTO =
        "(lower(o.codigo) like :" + PARAMETRO_TEXTO + " or lower(o.etiqueta) like :" + PARAMETRO_TEXTO + ")";
    private static final String FILTRO_OPCION_CODIGO = " where o.codigo = :" + PARAMETRO_CODIGO;
    private static final String FILTRO_OPCION_PANTALLA = " where o.modulo = :" + PARAMETRO_MODULO + " and o.ruta = :" + PARAMETRO_RUTA;

    private static final String BUSCAR_ROL = "codigo";
    private static final String BUSCAR_MIEMBRO_Y_PERMISO = "miembroId = ?1 and permiso = ?2";
    private static final String BUSCAR_ROL_Y_PERMISO = "rol = ?1 and permiso = ?2";
    private static final String BUSCAR_OPCION = "codigo = ?1";
    private static final String PERMISOS_DE_MODULO = "(select p.codigo from PermisoEntity p where p.modulo = ?1)";
    private static final String BORRAR_EXCEPCIONES_DE_MODULO = "permiso in " + PERMISOS_DE_MODULO;
    private static final String BORRAR_PERMISOS_DE_ROLES_DE_MODULO = "permiso in " + PERMISOS_DE_MODULO;
    private static final String BORRAR_PERMISOS_DE_MODULO = "modulo = ?1";

    /** Acciones que se crean con cada módulo y el comienzo de la descripción de su permiso (sigue el nombre del módulo). */
    private static final Map<String, String> ACCIONES_DE_MODULO = Map.of("access", "Entrar al módulo ", "read", "Consultar en ",
        "write", "Crear, cambiar o borrar en ");

    private static final Map<String, String> ORDEN_ROLES = Map.of("codigo", "r.codigo", "nombre", "r.nombre",
        "descripcion", "r.descripcion", "permisos", CUENTA_PERMISOS_DEL_ROL);
    private static final Map<String, String> ORDEN_PERMISOS = Map.of("codigo", "p.codigo", "modulo", "p.modulo",
        "accion", "p.accion", "descripcion", "p.descripcion");
    private static final Map<String, String> ORDEN_PERMISOS_DE_ROL = Map.of("permiso", "p.codigo", "modulo", "p.modulo",
        "accion", "p.accion", "asignado", "(" + ASIGNADO + ")");
    private static final Map<String, String> ORDEN_EXCEPCIONES = Map.of("permiso", "e.permiso", "efecto", "e.efecto");
    private static final Map<String, String> ORDEN_MODULOS = Map.of("codigo", "m.codigo", "etiqueta", "m.etiqueta",
        "orden", "m.orden", "opciones", CUENTA_OPCIONES_DEL_MODULO);
    private static final Map<String, String> ORDEN_OPCIONES = Map.of("codigo", "o.codigo", "ruta", "o.ruta", "etiqueta", "o.etiqueta",
        "orden", "o.orden", "permiso", "o.permiso", "hijos", CUENTA_HIJOS);
    private static final String DESEMPATE_ROLES = "r.codigo";
    private static final String DESEMPATE_PERMISOS = "p.codigo";
    private static final String DESEMPATE_EXCEPCIONES = "e.permiso";
    private static final String DESEMPATE_MODULOS = "m.codigo";
    private static final String DESEMPATE_OPCIONES = "o.codigo";

    private static final String COMODIN_LIKE = "%";
    private static final String ESCAPE_LIKE = "\\";
    private static final String COMODIN_UNO = "_";
    private static final String SEPARADOR_PERMISO = ":";
    private static final String CONJUNCION = " and ";
    private static final String CLAUSULA_WHERE = " where ";

    private final ConsultasHql consultas;
    private final RolPanacheRepository roles;
    private final PermisoPanacheRepository permisos;
    private final RolPermisoPanacheRepository permisosDeRoles;
    private final ExcepcionPermisoPanacheRepository excepciones;
    private final ModuloPanacheRepository modulos;
    private final OpcionMenuPanacheRepository opciones;

    @Inject
    public AccesoRepositoryImpl(ConsultasHql consultas, RolPanacheRepository roles, PermisoPanacheRepository permisos,
            RolPermisoPanacheRepository permisosDeRoles, ExcepcionPermisoPanacheRepository excepciones,
            ModuloPanacheRepository modulos, OpcionMenuPanacheRepository opciones) {
        this.consultas = consultas;
        this.roles = roles;
        this.permisos = permisos;
        this.permisosDeRoles = permisosDeRoles;
        this.excepciones = excepciones;
        this.modulos = modulos;
        this.opciones = opciones;
    }

    @Override
    public Uni<Set<String>> listarPermisosDeRoles(Collection<String> codigosDeRoles) {
        if (codigosDeRoles.isEmpty()) {
            return Uni.createFrom().item(new TreeSet<>());
        }
        return consultas.listar(PERMISOS_DE_ROLES, String.class, Map.of(PARAMETRO_ROLES, codigosDeRoles))
            .map(codigos -> new TreeSet<>(codigos));
    }

    @Override
    public Uni<Map<String, EfectoPermiso>> listarExcepcionesDeMiembro(UUID miembroId) {
        return excepciones.find(PARAMETRO_MIEMBRO, miembroId).list().map(filas -> {
            Map<String, EfectoPermiso> resultado = new LinkedHashMap<>();
            filas.forEach(fila -> resultado.put(fila.permiso, fila.efecto));
            return resultado;
        });
    }

    @Override
    public Uni<List<OpcionMenu>> listarOpcionesMenu(boolean conEmpresa) {
        return consultas.listar(SELECCION_OPCIONES + DESDE_OPCIONES + FILTRO_REQUIERE_EMPRESA + ORDEN_ARBOL, OpcionMenu.class,
            Map.of(PARAMETRO_CON_EMPRESA, conEmpresa));
    }


    @Override
    public Uni<ResultadoPagina<RolCatalogo>> listarRoles(int page, int limit, Boolean asignable, List<Orden> orden) {
        Map<String, Object> parametros = new LinkedHashMap<>();
        if (asignable != null) {
            parametros.put(PARAMETRO_ASIGNABLE, asignable);
        }
        String desde = DESDE_ROLES + (asignable == null ? "" : FILTRO_ASIGNABLE);
        return consultas.paginar(SELECCION_ROLES, desde, armarOrden(orden, ORDEN_ROLES, DESEMPATE_ROLES), RolCatalogo.class,
            parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<PermisoCatalogo>> listarPermisos(int page, int limit, String modulo, String texto,
            List<Orden> orden) {
        Map<String, Object> parametros = new LinkedHashMap<>();
        StringBuilder filtros = new StringBuilder();
        if (vacioANulo(modulo) != null) {
            parametros.put(PARAMETRO_MODULO, modulo.trim());
            filtros.append(FILTRO_PERMISO_MODULO);
        }
        String patron = armarPatron(texto);
        if (patron != null) {
            parametros.put(PARAMETRO_TEXTO, patron);
            filtros.append(filtros.isEmpty() ? "" : CONJUNCION).append(FILTRO_PERMISO_TEXTO);
        }
        String desde = DESDE_PERMISOS + (filtros.isEmpty() ? "" : CLAUSULA_WHERE + filtros);
        return consultas.paginar(SELECCION_PERMISOS, desde, armarOrden(orden, ORDEN_PERMISOS, DESEMPATE_PERMISOS),
            PermisoCatalogo.class, parametros, page, limit);
    }

    @Override
    public Uni<ResultadoPagina<PermisoDeRol>> listarPermisosDeRol(int page, int limit, String rol, Boolean asignado,
            List<Orden> orden) {
        String filtro = asignado == null ? "" : asignado ? SOLO_ASIGNADOS : SOLO_NO_ASIGNADOS;
        return consultas.paginar(SELECCION_PERMISOS_DE_ROL, DESDE_PERMISOS_DE_ROL + filtro,
            armarOrden(orden, ORDEN_PERMISOS_DE_ROL, DESEMPATE_PERMISOS), PermisoDeRol.class, Map.of(PARAMETRO_ROL, rol), page,
            limit);
    }

    @Override
    public Uni<ResultadoPagina<ExcepcionPermiso>> listarExcepciones(int page, int limit, UUID miembroId, List<Orden> orden) {
        return consultas.paginar(SELECCION_EXCEPCIONES, DESDE_EXCEPCIONES,
            armarOrden(orden, ORDEN_EXCEPCIONES, DESEMPATE_EXCEPCIONES), ExcepcionPermiso.class,
            Map.of(PARAMETRO_MIEMBRO, miembroId), page, limit);
    }

    @Override
    public Uni<Boolean> existeRol(String rol) {
        return roles.count(BUSCAR_ROL, rol).map(cantidad -> cantidad > 0);
    }

    @Override
    public Uni<PermisoCatalogo> buscarPermiso(String permiso) {
        return permisos.find("codigo", permiso).firstResult().map(fila -> fila == null ? null
            : new PermisoCatalogo(fila.codigo, fila.modulo, fila.accion, fila.descripcion));
    }

    @Override
    public Uni<Void> asignarPermisoARol(String rol, String permiso) {
        return permisosDeRoles.find(BUSCAR_ROL_Y_PERMISO, rol, permiso).firstResult().chain(existente -> {
            if (existente != null) {
                return Uni.createFrom().voidItem();
            }
            RolPermisoEntity nueva = new RolPermisoEntity();
            nueva.id = UuidV7.generar();
            nueva.rol = rol;
            nueva.permiso = permiso;
            return permisosDeRoles.persist(nueva).replaceWithVoid();
        });
    }

    @Override
    public Uni<Boolean> quitarPermisoDeRol(String rol, String permiso) {
        return permisosDeRoles.delete(BUSCAR_ROL_Y_PERMISO, rol, permiso).map(borradas -> borradas > 0);
    }

    @Override
    public Uni<Void> guardarExcepcion(UUID miembroId, String permiso, EfectoPermiso efecto) {
        return excepciones.find(BUSCAR_MIEMBRO_Y_PERMISO, miembroId, permiso).firstResult().chain(existente -> {
            ExcepcionPermisoEntity fila = existente != null ? existente : new ExcepcionPermisoEntity();
            if (existente == null) {
                fila.id = UuidV7.generar();
                fila.miembroId = miembroId;
                fila.permiso = permiso;
            }
            fila.efecto = efecto;
            return excepciones.persist(fila).replaceWithVoid();
        });
    }

    @Override
    public Uni<Boolean> eliminarExcepcion(UUID miembroId, String permiso) {
        return excepciones.delete(BUSCAR_MIEMBRO_Y_PERMISO, miembroId, permiso).map(borradas -> borradas > 0);
    }

    @Override
    public Uni<ResultadoPagina<ModuloCatalogo>> listarModulos(int page, int limit, String texto, List<Orden> orden) {
        Map<String, Object> parametros = new LinkedHashMap<>();
        String patron = armarPatron(texto);
        if (patron != null) {
            parametros.put(PARAMETRO_TEXTO, patron);
        }
        String desde = DESDE_MODULOS + (patron == null ? "" : FILTRO_MODULO_TEXTO);
        return consultas.paginar(SELECCION_MODULOS, desde, armarOrden(orden, ORDEN_MODULOS, DESEMPATE_MODULOS),
            ModuloCatalogo.class, parametros, page, limit);
    }

    @Override
    public Uni<ModuloCatalogo> buscarModulo(String codigo) {
        return consultas.buscar(SELECCION_MODULOS + DESDE_MODULOS + FILTRO_MODULO_CODIGO, ModuloCatalogo.class,
            Map.of(PARAMETRO_MODULO, codigo));
    }

    @Override
    public Uni<Void> crearModulo(String codigo, String etiqueta, int orden, String icono) {
        ModuloEntity modulo = new ModuloEntity();
        modulo.id = UuidV7.generar();
        modulo.codigo = codigo;
        modulo.etiqueta = etiqueta;
        modulo.orden = orden;
        modulo.icono = vacioANulo(icono);
        // Se guarda primero el módulo: sus permisos lo referencian por código.
        Uni<Void> guardado = modulos.persistAndFlush(modulo).replaceWithVoid();
        // Una sesión reactiva no admite operaciones en paralelo: los permisos se guardan uno tras otro.
        for (Map.Entry<String, String> accion : ACCIONES_DE_MODULO.entrySet()) {
            PermisoEntity permiso = armarPermisoDeModulo(codigo, etiqueta, accion.getKey(), accion.getValue());
            guardado = guardado.chain(() -> permisos.persist(permiso).replaceWithVoid());
        }
        return guardado;
    }

    @Override
    public Uni<Boolean> actualizarModulo(String codigo, String etiqueta, int orden, String icono) {
        return modulos.find("codigo", codigo).firstResult().map(modulo -> {
            if (modulo == null) {
                return false;
            }
            modulo.etiqueta = etiqueta;
            modulo.orden = orden;
            modulo.icono = vacioANulo(icono);
            return true;
        });
    }

    @Override
    public Uni<Void> eliminarModulo(String codigo) {
        return excepciones.delete(BORRAR_EXCEPCIONES_DE_MODULO, codigo)
            .chain(() -> permisosDeRoles.delete(BORRAR_PERMISOS_DE_ROLES_DE_MODULO, codigo))
            .chain(() -> permisos.delete(BORRAR_PERMISOS_DE_MODULO, codigo))
            .chain(() -> modulos.delete("codigo", codigo))
            .replaceWithVoid();
    }

    @Override
    public Uni<ResultadoPagina<OpcionMenu>> listarOpciones(int page, int limit, String padre, String modulo, String texto,
            List<Orden> orden) {
        Map<String, Object> parametros = new LinkedHashMap<>();
        List<String> filtros = new ArrayList<>();
        if (padre != null) {
            parametros.put(PARAMETRO_PADRE, padre);
            filtros.add(FILTRO_OPCION_PADRE);
        }
        if (modulo != null) {
            parametros.put(PARAMETRO_MODULO, modulo);
            filtros.add(FILTRO_OPCION_MODULO);
        }
        String patron = armarPatron(texto);
        if (patron != null) {
            parametros.put(PARAMETRO_TEXTO, patron);
            filtros.add(FILTRO_OPCION_TEXTO);
        }
        String desde = DESDE_OPCIONES + (filtros.isEmpty() ? "" : CLAUSULA_WHERE + String.join(" and ", filtros));
        return consultas.paginar(SELECCION_OPCIONES, desde, armarOrden(orden, ORDEN_OPCIONES, DESEMPATE_OPCIONES),
            OpcionMenu.class, parametros, page, limit);
    }

    @Override
    public Uni<OpcionMenu> buscarOpcion(String codigo) {
        return consultas.buscar(SELECCION_OPCIONES + DESDE_OPCIONES + FILTRO_OPCION_CODIGO, OpcionMenu.class,
            Map.of(PARAMETRO_CODIGO, codigo));
    }

    @Override
    public Uni<OpcionMenu> buscarPantalla(String modulo, String ruta) {
        return consultas.buscar(SELECCION_OPCIONES + DESDE_OPCIONES + FILTRO_OPCION_PANTALLA, OpcionMenu.class,
            Map.of(PARAMETRO_MODULO, modulo, PARAMETRO_RUTA, ruta));
    }

    @Override
    public Uni<Void> crearOpcion(OpcionMenu opcion) {
        return buscarIdDePadre(opcion.padre()).chain(padreId -> {
            OpcionMenuEntity fila = new OpcionMenuEntity();
            fila.id = UuidV7.generar();
            fila.codigo = opcion.codigo();
            copiarOpcion(opcion, padreId, fila);
            return opciones.persist(fila).replaceWithVoid();
        });
    }

    @Override
    public Uni<Boolean> actualizarOpcion(OpcionMenu opcion) {
        return buscarIdDePadre(opcion.padre()).chain(padreId -> opciones.find(BUSCAR_OPCION, opcion.codigo()).firstResult()
            .map(fila -> {
                if (fila == null) {
                    return false;
                }
                copiarOpcion(opcion, padreId, fila);
                return true;
            }));
    }

    @Override
    public Uni<Void> eliminarOpcion(String codigo) {
        return opciones.delete(BUSCAR_OPCION, codigo).replaceWithVoid();
    }

    @Override
    public Uni<Boolean> existePermiso(String permiso) {
        return permisos.count("codigo", permiso).map(cantidad -> cantidad > 0);
    }

    /** El id de la opción con ese código; nulo si no se indica uno. */
    private Uni<UUID> buscarIdDePadre(String codigo) {
        if (codigo == null) {
            return Uni.createFrom().nullItem();
        }
        return opciones.find(BUSCAR_OPCION, codigo).firstResult().map(padre -> padre == null ? null : padre.id);
    }

    private static void copiarOpcion(OpcionMenu opcion, UUID padreId, OpcionMenuEntity fila) {
        fila.padreId = padreId;
        fila.modulo = opcion.modulo();
        fila.ruta = opcion.ruta();
        fila.etiqueta = opcion.etiqueta();
        fila.orden = opcion.orden();
        fila.permiso = opcion.permiso();
        fila.icono = opcion.icono();
    }

    private static PermisoEntity armarPermisoDeModulo(String modulo, String etiqueta, String accion, String descripcion) {
        PermisoEntity permiso = new PermisoEntity();
        permiso.id = UuidV7.generar();
        permiso.codigo = modulo + SEPARADOR_PERMISO + accion;
        permiso.modulo = modulo;
        permiso.accion = accion;
        permiso.descripcion = descripcion + etiqueta;
        return permiso;
    }

    /** Traduce los campos validados a rutas fijas y siempre cierra con una columna única para que el orden sea estable. */
    private static String armarOrden(List<Orden> orden, Map<String, String> columnas, String desempate) {
        String criterios = orden.stream()
            .filter(criterio -> columnas.containsKey(criterio.campo()))
            .map(criterio -> columnas.get(criterio.campo()) + (criterio.ascendente() ? " asc" : " desc"))
            .collect(Collectors.joining(", "));
        return " order by " + (criterios.isEmpty() ? "" : criterios + ", ") + desempate;
    }

    private static String vacioANulo(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    /** {@code %texto%} en minúscula, con los comodines del propio texto escapados para que se busquen tal cual. */
    private static String armarPatron(String texto) {
        String limpio = vacioANulo(texto);
        if (limpio == null) {
            return null;
        }
        String escapado = limpio.toLowerCase(Locale.ROOT).replace(ESCAPE_LIKE, ESCAPE_LIKE + ESCAPE_LIKE)
            .replace(COMODIN_LIKE, ESCAPE_LIKE + COMODIN_LIKE).replace(COMODIN_UNO, ESCAPE_LIKE + COMODIN_UNO);
        return COMODIN_LIKE + escapado + COMODIN_LIKE;
    }
}
