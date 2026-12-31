package com.facturacion.comprobantes.domain.catalogo;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import com.facturacion.commons.error.Mensajes;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.domain.model.enums.Catalogo;
import com.facturacion.comprobantes.domain.model.enums.ImpuestoSri;
import com.facturacion.comprobantes.domain.model.enums.TipoTarifa;
import com.facturacion.comprobantes.shared.error.CodigoError;

/**
 * Descripción de un {@link Catalogo}: columnas tipadas y columnas clave (las de las tablas de
 * {@code V1__init.sql}; el nombre de la tabla es {@code catalogo.nombre()}). Todos los catálogos tienen la
 * misma forma de operación (listar, guardar por clave, publicar por Kafka), así que en vez de una entidad +
 * recurso REST por catálogo se describen una vez aquí y {@code CatalogoService} los trata de forma genérica.
 */
public record CatalogoDef(Catalogo catalogo, List<Columna> columnas) {

    public enum Tipo { TEXTO, DECIMAL, FECHA, BOOLEANO }

    /** Nombres de las columnas con significado propio en las reglas. */
    public static final String COL_ACTIVO = "activo";
    /** La fila que los formularios nuevos traen elegida. */
    public static final String COL_PREDETERMINADO = "predeterminado";
    public static final String COL_IMPUESTO = "impuesto_codigo";
    public static final String COL_VIGENTE_DESDE = "vigente_desde";
    public static final String COL_VIGENTE_HASTA = "vigente_hasta";
    public static final String COL_TARIFA = "tarifa";
    public static final String COL_PORCENTAJE = "porcentaje";
    public static final String COL_PORCENTAJE_MAXIMO = "porcentaje_maximo";
    public static final String COL_TIPO_TARIFA = "tipo_tarifa";
    public static final String COL_FECHA = "fecha";

    /** "La ficha no publica fecha de inicio" — mismo valor por defecto que las tablas. */
    public static final LocalDate SIN_FECHA_INICIO = LocalDate.of(1900, 1, 1);

    private static final BigDecimal MAXIMO_PORCENTAJE = new BigDecimal("100");
    private static final BigDecimal MAXIMO_TARIFA = new BigDecimal("1000");

    /**
     * De qué otro catálogo salen los valores permitidos de una columna: solo sus filas activas y vigentes que además
     * cumplan el filtro.
     *
     * @param columnaValor la columna que se guarda
     * @param columnaTexto la columna con el nombre que ve el usuario
     */
    public record Referencia(Catalogo catalogo, String columnaValor, String columnaTexto, Map<String, String> filtro) {
    }

    /**
     * @param referencia catálogo del que salen los valores permitidos; null si el valor es libre
     * @param clave      forma parte de la clave primaria
     * @param requerido  debe venir en el body al guardar (si no tiene {@code valorPorDefecto})
     * @param maxLong    longitud máxima para TEXTO (la de la columna)
     */
    public record Columna(String nombre, Tipo tipo, boolean clave, boolean requerido, int maxLong,
            String valorPorDefecto, Referencia referencia) {

        static Columna referida(String nombre, int maxLong, Referencia referencia) {
            return new Columna(nombre, Tipo.TEXTO, false, true, maxLong, null, referencia);
        }

        static Columna texto(String nombre, int maxLong, boolean clave) {
            return new Columna(nombre, Tipo.TEXTO, clave, true, maxLong, null, null);
        }

        static Columna decimal(String nombre) {
            return new Columna(nombre, Tipo.DECIMAL, false, true, 0, null, null);
        }

        static Columna fecha(String nombre) {
            return new Columna(nombre, Tipo.FECHA, true, true, 0, null, null);
        }

        static Columna decimalOpcional(String nombre) {
            return new Columna(nombre, Tipo.DECIMAL, false, false, 0, null, null);
        }

        static Columna booleano(String nombre, boolean porDefecto) {
            return new Columna(nombre, Tipo.BOOLEANO, false, false, 0, String.valueOf(porDefecto), null);
        }

        static Columna claveConDefecto(String nombre, int maxLong, String valorPorDefecto) {
            return new Columna(nombre, Tipo.TEXTO, true, false, maxLong, valorPorDefecto, null);
        }

        static Columna predeterminado() {
            return booleano(COL_PREDETERMINADO, false);
        }

        static Columna activo() {
            return booleano(COL_ACTIVO, true);
        }

        static Columna fechaDesde(boolean clave) {
            return new Columna(COL_VIGENTE_DESDE, Tipo.FECHA, clave, false, 0, SIN_FECHA_INICIO.toString(), null);
        }

        static Columna fechaHasta() {
            return new Columna(COL_VIGENTE_HASTA, Tipo.FECHA, false, false, 0, null, null);
        }
    }

    public static final List<CatalogoDef> TODOS = List.of(
        new CatalogoDef(Catalogo.IMPUESTO, List.of(
            Columna.texto("codigo", 2, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.TARIFA_IMPUESTO, List.of(
            Columna.texto("impuesto_codigo", 2, true),
            Columna.texto("codigo_porcentaje", 4, true),
            Columna.texto("descripcion", 200, false),
            Columna.decimal(COL_TARIFA),
            Columna.claveConDefecto(COL_TIPO_TARIFA, 10, TipoTarifa.PORCENTAJE.name()),
            Columna.fechaDesde(true),
            Columna.fechaHasta(),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.FORMA_PAGO, List.of(
            Columna.texto("codigo", 2, true),
            Columna.texto("descripcion", 100, false),
            Columna.fechaDesde(false),
            Columna.fechaHasta(),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.TIPO_IDENTIFICACION, List.of(
            Columna.texto("codigo", 2, true),
            Columna.texto("descripcion", 100, false),
            Columna.booleano("solo_factura", false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.IMPUESTO_RETENCION, List.of(
            Columna.texto("codigo", 2, true),
            Columna.texto("descripcion", 100, false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.RETENCION, List.of(
            Columna.texto("impuesto_codigo", 2, true),
            Columna.texto("codigo", 5, true),
            Columna.fechaDesde(true),
            Columna.texto("descripcion", 150, false),
            Columna.decimal(COL_PORCENTAJE),
            Columna.decimalOpcional(COL_PORCENTAJE_MAXIMO),
            Columna.fechaHasta(),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.SUSTENTO_TRIBUTARIO, List.of(
            Columna.texto("codigo", 2, true),
            Columna.texto("descripcion", 300, false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.TIPO_COMPROBANTE, List.of(
            Columna.texto("codigo", 2, true),
            Columna.texto("clave", 30, false),
            Columna.texto("descripcion", 100, false),
            Columna.decimalOpcional("dia_limite_anulacion"),
            Columna.booleano("requiere_aceptacion_anulacion", false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.UNIDAD_MEDIDA, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.AMBIENTE, List.of(
            Columna.texto("codigo", 20, true),
            Columna.texto("descripcion", 100, false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.REGIMEN_RIMPE, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.texto("leyenda", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.ESTADO_SAGA, List.of(
            Columna.texto("codigo", 40, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.ESTADO_ENVIO_SRI, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.ESTADO_CORREO, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.PASO_SAGA, List.of(
            Columna.texto("codigo", 40, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.ESTADO_PASO_SAGA, List.of(
            Columna.texto("codigo", 20, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.ESTADO_COMPROBANTE, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.TIPO_ESTABLECIMIENTO, List.of(
            Columna.texto("codigo", 20, true),
            Columna.texto("descripcion", 100, false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.COLOR_INTERFAZ, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.texto("hex", 7, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.FERIADO, List.of(
            Columna.fecha(COL_FECHA),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.ANCHO_TICKET, List.of(
            Columna.texto("codigo", 3, true),
            Columna.texto("descripcion", 100, false),
            Columna.decimal("columnas"),
            Columna.activo())),
        new CatalogoDef(Catalogo.PLAN, List.of(
            Columna.texto("codigo", 20, true),
            Columna.texto("descripcion", 100, false),
            Columna.texto("categoria", 50, false),
            Columna.texto("periodicidad", 10, false),
            Columna.decimalOpcional("comprobantes_incluidos"),
            Columna.decimal("precio"),
            Columna.referida("iva_codigo_porcentaje", 4, new Referencia(Catalogo.TARIFA_IMPUESTO, "codigo_porcentaje", "descripcion",
                Map.of("impuesto_codigo", ImpuestoSri.IVA.codigo()))),
            Columna.activo())),
        new CatalogoDef(Catalogo.TIPO_ITEM, List.of(
            Columna.texto("codigo", 20, true),
            Columna.texto("descripcion", 100, false),
            Columna.predeterminado(),
            Columna.activo())),
        new CatalogoDef(Catalogo.TIPO_MOVIMIENTO, List.of(
            Columna.texto("codigo", 30, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.EFECTO_PERMISO, List.of(
            Columna.texto("codigo", 20, true),
            Columna.texto("descripcion", 100, false),
            Columna.activo())),
        new CatalogoDef(Catalogo.AGRUPACION_REPORTE, List.of(
            Columna.texto("codigo", 10, true),
            Columna.texto("descripcion", 100, false),
            Columna.predeterminado(),
            Columna.activo())));

    public static Optional<CatalogoDef> buscar(String nombre) {
        return Catalogo.buscarPorNombre(nombre).flatMap(catalogo -> TODOS.stream().filter(definicion -> catalogo.equals(definicion.catalogo)).findFirst());
    }

    /** Nombre de cable del catálogo (también el nombre de su tabla). */
    public String nombre() {
        return catalogo.nombre();
    }

    public List<Columna> listarClaves() {
        return columnas.stream().filter(Columna::clave).toList();
    }

    /**
     * Entre qué filas solo una puede ser la predeterminada: las del mismo impuesto en los catálogos que las agrupan por
     * impuesto, y todo el catálogo (mapa vacío) en los demás.
     */
    public Map<String, Object> armarGrupoPredeterminado(Map<String, Object> valores) {
        return columnas.stream().anyMatch(columna -> COL_IMPUESTO.equals(columna.nombre()))
            ? Map.of(COL_IMPUESTO, valores.get(COL_IMPUESTO)) : Map.of();
    }

    public boolean tieneVigencia() {
        return columnas.stream().anyMatch(columna -> columna.nombre.equals(COL_VIGENTE_HASTA));
    }

    /**
     * Valida el body de un PUT y devuelve los valores normalizados por columna: TEXTO como String, DECIMAL como
     * String plano (sin notación científica), FECHA como String ISO (yyyy-MM-dd), BOOLEANO como Boolean. Los
     * problemas por campo se agrupan en un solo {@link CodigoError#CAMPOS_INVALIDOS} con su lista de detalles.
     */
    public Map<String, Object> validar(Map<String, Object> body) {
        if (body == null) {
            throw new ErrorNegocioException(CodigoError.CUERPO_OBLIGATORIO);
        }
        for (String campo : body.keySet()) {
            if (columnas.stream().noneMatch(columna -> columna.nombre.equals(campo))) {
                throw new ErrorNegocioException(CodigoError.CAMPO_DESCONOCIDO, campo, nombre(),
                    columnas.stream().map(Columna::nombre).toList());
            }
        }
        Map<String, Object> valores = new LinkedHashMap<>();
        List<String> errores = new ArrayList<>();
        for (Columna columna : columnas) {
            Object crudo = body.get(columna.nombre);
            boolean ausente = crudo == null || (crudo instanceof String s && s.isBlank());
            if (ausente) {
                if (columna.valorPorDefecto != null) {
                    crudo = Tipo.BOOLEANO.equals(columna.tipo)
                        ? Boolean.valueOf(columna.valorPorDefecto) : columna.valorPorDefecto;
                } else if (columna.requerido || columna.clave) {
                    errores.add(Mensajes.obtenerTexto(CodigoError.CAMPO_OBLIGATORIO, columna.nombre));
                    continue;
                } else {
                    valores.put(columna.nombre, null);
                    continue;
                }
            }
            try {
                valores.put(columna.nombre, normalizar(columna, crudo));
            } catch (ErrorNegocioException excepcion) {
                errores.add(excepcion.getMessage());
            }
        }
        if (!errores.isEmpty()) {
            throw ErrorNegocioException.crearConDetalles(CodigoError.CAMPOS_INVALIDOS, errores, nombre());
        }
        validarRangos(valores);
        return valores;
    }

    /**
     * Valida el body de un PATCH de estado: solo las columnas clave (las que tienen valor por defecto pueden omitirse)
     * y {@code activo}, obligatorio. Devuelve los valores normalizados de esas columnas.
     */
    public Map<String, Object> validarEstado(Map<String, Object> body) {
        if (body == null) {
            throw new ErrorNegocioException(CodigoError.CUERPO_OBLIGATORIO);
        }
        List<String> permitidas = columnas.stream()
            .filter(columna -> columna.clave || COL_ACTIVO.equals(columna.nombre)).map(Columna::nombre).toList();
        for (String campo : body.keySet()) {
            if (!permitidas.contains(campo)) {
                throw new ErrorNegocioException(CodigoError.CAMPO_DESCONOCIDO, campo, nombre(), permitidas);
            }
        }
        Map<String, Object> valores = new LinkedHashMap<>();
        List<String> errores = new ArrayList<>();
        for (Columna columna : columnas) {
            if (!permitidas.contains(columna.nombre)) {
                continue;
            }
            Object crudo = body.get(columna.nombre);
            boolean ausente = crudo == null || (crudo instanceof String s && s.isBlank());
            if (ausente && columna.valorPorDefecto != null && columna.clave) {
                crudo = columna.valorPorDefecto;
                ausente = false;
            }
            if (ausente) {
                errores.add(Mensajes.obtenerTexto(CodigoError.CAMPO_OBLIGATORIO, columna.nombre));
                continue;
            }
            try {
                valores.put(columna.nombre, normalizar(columna, crudo));
            } catch (ErrorNegocioException excepcion) {
                errores.add(excepcion.getMessage());
            }
        }
        if (!errores.isEmpty()) {
            throw ErrorNegocioException.crearConDetalles(CodigoError.CAMPOS_INVALIDOS, errores, nombre());
        }
        return valores;
    }

    private static Object normalizar(Columna columna, Object crudo) {
        switch (columna.tipo) {
            case TEXTO -> {
                String texto = crudo.toString().trim();
                if (texto.isEmpty() || texto.length() > columna.maxLong) {
                    throw new ErrorNegocioException(CodigoError.CAMPO_LONGITUD, columna.nombre, columna.maxLong);
                }
                return texto;
            }
            case DECIMAL -> {
                try {
                    return new BigDecimal(crudo.toString().trim()).toPlainString();
                } catch (NumberFormatException excepcion) {
                    throw new ErrorNegocioException(CodigoError.CAMPO_NUMERICO, columna.nombre);
                }
            }
            case FECHA -> {
                try {
                    return LocalDate.parse(crudo.toString().trim()).toString();
                } catch (DateTimeParseException excepcion) {
                    throw new ErrorNegocioException(CodigoError.CAMPO_FECHA, columna.nombre);
                }
            }
            case BOOLEANO -> {
                if (crudo instanceof Boolean valorBooleano) {
                    return valorBooleano;
                }
                String texto = crudo.toString().trim().toLowerCase();
                if (texto.equals("true") || texto.equals("false")) {
                    return Boolean.valueOf(texto);
                }
                throw new ErrorNegocioException(CodigoError.CAMPO_BOOLEANO, columna.nombre);
            }
            default -> throw new IllegalStateException("Tipo de columna no soportado: " + columna.tipo);
        }
    }

    private void validarRangos(Map<String, Object> valores) {
        validarRango(valores, COL_TARIFA, MAXIMO_TARIFA);
        validarRango(valores, COL_PORCENTAJE, MAXIMO_PORCENTAJE);
        validarRango(valores, COL_PORCENTAJE_MAXIMO, MAXIMO_PORCENTAJE);
        validarTopeDelPorcentaje(valores);
        validarTipoTarifa(valores);
        if (valores.get(COL_VIGENTE_HASTA) != null) {
            LocalDate desde = LocalDate.parse((String) valores.get(COL_VIGENTE_DESDE));
            LocalDate hasta = LocalDate.parse((String) valores.get(COL_VIGENTE_HASTA));
            if (hasta.isBefore(desde)) {
                throw ErrorNegocioException.crearConDetalles(CodigoError.CAMPOS_INVALIDOS,
                    List.of(Mensajes.obtenerTexto(CodigoError.VIGENCIA_INVERTIDA)), nombre());
            }
        }
    }

    private void validarTopeDelPorcentaje(Map<String, Object> valores) {
        if (valores.get(COL_PORCENTAJE_MAXIMO) != null
            && new BigDecimal((String) valores.get(COL_PORCENTAJE_MAXIMO)).compareTo(new BigDecimal((String) valores.get(COL_PORCENTAJE))) < 0) {
            throw ErrorNegocioException.crearConDetalles(CodigoError.CAMPOS_INVALIDOS,
                List.of(Mensajes.obtenerTexto(CodigoError.PORCENTAJE_MAXIMO_MENOR_QUE_MINIMO, COL_PORCENTAJE_MAXIMO, COL_PORCENTAJE)), nombre());
        }
    }

    private void validarTipoTarifa(Map<String, Object> valores) {
        Object tipo = valores.get(COL_TIPO_TARIFA);
        if (tipo != null && Arrays.stream(TipoTarifa.values()).noneMatch(tipoTarifa -> tipoTarifa.name().equals(tipo))) {
            throw ErrorNegocioException.crearConDetalles(CodigoError.CAMPOS_INVALIDOS, List.of(Mensajes.obtenerTexto(
                CodigoError.CAMPO_VALOR_NO_PERMITIDO, COL_TIPO_TARIFA, Arrays.toString(TipoTarifa.values()))), nombre());
        }
    }

    private void validarRango(Map<String, Object> valores, String campo, BigDecimal maximo) {
        if (valores.get(campo) != null) {
            BigDecimal valor = new BigDecimal((String) valores.get(campo));
            if (valor.signum() < 0 || valor.compareTo(maximo) > 0) {
                throw ErrorNegocioException.crearConDetalles(CodigoError.CAMPOS_INVALIDOS,
                    List.of(Mensajes.obtenerTexto(CodigoError.RANGO_FUERA_DE_LIMITES, campo, maximo.toPlainString())),
                    nombre());
            }
        }
    }
}
