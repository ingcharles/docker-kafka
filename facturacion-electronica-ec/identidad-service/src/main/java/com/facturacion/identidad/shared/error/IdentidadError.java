package com.facturacion.identidad.shared.error;

import com.facturacion.commons.error.ErrorCatalogo;

/**
 * Catálogo de errores HTTP propios de identidad-service (prefijo {@code IDE}); los genéricos (404, 401, 409) son
 * {@code ErrorComun}. El texto de cada uno está en {@code mensajes.properties}.
 */
public enum IdentidadError implements ErrorCatalogo {

    PUNTO_EMISION_SIN_ESTABLECIMIENTO("IDE-400-001", 400, "api_key.punto_emision_sin_establecimiento"),
    ROL_INVALIDO("IDE-400-002", 400, "membresia.rol_invalido"),
    RECUPERACION_TOKEN_INVALIDO("IDE-400-003", 400, "recuperacion.token_invalido"),
    PERMISO_DE_OTRO_MODULO("IDE-400-004", 400, "accesos.permiso_de_otro_modulo"),
    OPCION_PADRE_INVALIDO("IDE-400-005", 400, "accesos.opcion_padre_invalido"),
    OPCION_INVALIDA("IDE-400-006", 400, "accesos.opcion_invalida"),
    CREDENCIALES_INVALIDAS("IDE-401-001", 401, "credenciales.invalidas"),
    PASSWORD_ACTUAL_INCORRECTA("IDE-401-002", 401, "credenciales.password_actual_incorrecta"),
    SEGUNDO_FACTOR_DESAFIO_INVALIDO("IDE-401-003", 401, "segundo_factor.desafio_invalido"),
    SEGUNDO_FACTOR_CODIGO_INCORRECTO("IDE-401-004", 401, "segundo_factor.codigo_incorrecto"),
    CIFRADO_FALLIDO("IDE-500-001", 500, "segundo_factor.cifrado_fallido"),
    QR_FALLIDO("IDE-500-002", 500, "segundo_factor.qr_fallido"),
    AUTENTICACION_SATURADA("IDE-429-001", 429, "autenticacion.saturada"),
    ROL_INSUFICIENTE("IDE-403-001", 403, "membresia.rol_insuficiente"),
    SIN_ASOCIACION("IDE-403-003", 403, "membresia.sin_asociacion"),
    ALCANCE_FUERA_DEL_MIEMBRO("IDE-403-004", 403, "token_web.alcance_fuera_del_miembro"),
    SUPER_ADMIN_NO_AUTORIZADO("IDE-403-005", 403, "token_super_admin.no_autorizado"),
    CAMBIO_DE_CONTRASENA_PENDIENTE("IDE-403-007", 403, "credenciales.cambio_pendiente"),
    CONTRASENA_IGUAL_AL_CORREO("IDE-400-007", 400, "credenciales.password_igual_al_correo"),
    CONTRASENA_COMUN("IDE-400-008", 400, "credenciales.password_comun"),
    EXCEPCION_PROPIA("IDE-403-006", 403, "accesos.excepcion_propia"),
    USUARIO_NO_ENCONTRADO("IDE-404-001", 404, "usuario.no_encontrado"),
    USUARIO_SIN_REGISTRO_POR_CORREO("IDE-404-002", 404, "usuario.sin_registro_por_correo"),
    NO_ASOCIADO_AL_RUC("IDE-404-003", 404, "membresia.no_asociado_al_ruc"),
    MIEMBRO_NO_ASOCIADO_AL_RUC("IDE-404-004", 404, "membresia.miembro_no_asociado_al_ruc"),
    ESTABLECIMIENTO_ACTIVO_NO_ENCONTRADO("IDE-404-005", 404, "api_key.establecimiento_activo_no_encontrado"),
    PUNTO_EMISION_ACTIVO_NO_ENCONTRADO("IDE-404-006", 404, "api_key.punto_emision_activo_no_encontrado"),
    API_KEY_NO_ENCONTRADA("IDE-404-007", 404, "api_key.no_encontrada"),
    ROL_NO_ENCONTRADO("IDE-404-008", 404, "accesos.rol_no_encontrado"),
    PERMISO_NO_ENCONTRADO("IDE-404-009", 404, "accesos.permiso_no_encontrado"),
    EXCEPCION_NO_ENCONTRADA("IDE-404-010", 404, "accesos.excepcion_no_encontrada"),
    PERMISO_NO_ASIGNADO_AL_ROL("IDE-404-011", 404, "accesos.permiso_no_asignado_al_rol"),
    MODULO_NO_ENCONTRADO("IDE-404-012", 404, "accesos.modulo_no_encontrado"),
    OPCION_NO_ENCONTRADA("IDE-404-013", 404, "accesos.opcion_no_encontrada"),
    EMAIL_DUPLICADO("IDE-409-001", 409, "usuario.email_duplicado"),
    API_KEY_NOMBRE_DUPLICADO("IDE-409-002", 409, "api_key.nombre_duplicado"),
    USUARIO_YA_TIENE_ACCESO("IDE-409-003", 409, "membresia.usuario_ya_tiene_acceso"),
    ULTIMO_ADMIN("IDE-409-004", 409, "membresia.ultimo_admin"),
    MODULO_YA_EXISTE("IDE-409-005", 409, "accesos.modulo_ya_existe"),
    OPCION_YA_EXISTE("IDE-409-006", 409, "accesos.opcion_ya_existe"),
    MODULO_CON_OPCIONES("IDE-409-007", 409, "accesos.modulo_con_opciones"),
    OPCION_CON_HIJOS("IDE-409-008", 409, "accesos.opcion_con_hijos");

    private final String codigo;
    private final int estadoHttp;
    private final String claveMensaje;

    IdentidadError(String codigo, int estadoHttp, String claveMensaje) {
        this.codigo = codigo;
        this.estadoHttp = estadoHttp;
        this.claveMensaje = claveMensaje;
    }

    @Override
    public String codigo() {
        return codigo;
    }

    @Override
    public int estadoHttp() {
        return estadoHttp;
    }

    @Override
    public String claveMensaje() {
        return claveMensaje;
    }
}
