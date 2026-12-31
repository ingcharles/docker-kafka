package com.facturacion.comprobantes.shared.error;

import com.facturacion.commons.error.ErrorCatalogo;

/**
 * Errores de negocio de la emisión de comprobantes contra los catálogos y reglas del SRI. Cada uno lleva el
 * {@code codigo} estable que recibe el cliente, el {@code estadoHttp} y la {@code claveMensaje} del texto en
 * {@code mensajes.properties} (con {@code {0}}, {@code {1}}... para los parámetros). El texto nunca se escribe
 * en el código.
 */
public enum CodigoError implements ErrorCatalogo {

    // Formas de pago (Tabla 24) y reglas de <pagos>
    PAGO_FORMA_NO_VIGENTE("COMP-400-101", 400, "pago.forma_no_vigente"),
    PAGO_RETENCION_SIN_PLAZO("COMP-400-102", 400, "pago.retencion_sin_plazo"),
    PAGO_PLAZO_SIN_UNIDAD("COMP-400-103", 400, "pago.plazo_sin_unidad"),
    PAGO_UNIDAD_SIN_PLAZO("COMP-400-104", 400, "pago.unidad_sin_plazo"),
    PAGO_PLAZO_NO_NUMERICO("COMP-400-105", 400, "pago.plazo_no_numerico"),
    PAGO_PLAZO_FUERA_DE_RANGO("COMP-400-106", 400, "pago.plazo_fuera_de_rango"),
    PAGO_UNIDAD_TIEMPO_LARGA("COMP-400-107", 400, "pago.unidad_tiempo_larga"),
    PAGOS_NO_CUADRAN("COMP-400-108", 400, "pago.no_cuadran"),
    NEGOCIABLE_SIN_PLAZO("COMP-400-109", 400, "pago.negociable_sin_plazo"),
    NEGOCIABLE_SIN_DIRECCION("COMP-400-110", 400, "pago.negociable_sin_direccion"),

    // Impuestos y tarifas (Tablas 16 y 17)
    IMPUESTO_NO_EXISTE("COMP-400-201", 400, "impuesto.no_existe"),
    PORCENTAJE_IMPUESTO_NO_VIGENTE("COMP-400-202", 400, "impuesto.porcentaje_no_vigente"),
    TARIFA_NO_COINCIDE("COMP-400-203", 400, "impuesto.tarifa_no_coincide"),
    TARIFA_NO_DISPONIBLE("COMP-400-204", 400, "impuesto.tarifa_no_disponible"),
    BASE_IMPONIBLE_NO_APLICA("COMP-400-205", 400, "impuesto.base_no_aplica"),
    TIPO_TARIFA_NO_VIGENTE("COMP-400-206", 400, "impuesto.tipo_tarifa_no_vigente"),

    // Identificación del receptor (Tabla 6)
    TIPO_IDENTIFICACION_NO_EXISTE("COMP-400-301", 400, "identificacion.tipo_no_existe"),
    CONSUMIDOR_FINAL_SOLO_FACTURA("COMP-400-302", 400, "identificacion.consumidor_final_solo_factura"),
    IDENTIFICACION_FIJA_INCORRECTA("COMP-400-303", 400, "identificacion.fija_incorrecta"),
    IDENTIFICACION_FIJA_CON_OTRO_TIPO("COMP-400-304", 400, "identificacion.fija_con_otro_tipo"),
    IDENTIFICACION_LONGITUD_INVALIDA("COMP-400-305", 400, "identificacion.longitud_invalida"),
    CONSUMIDOR_FINAL_EXCEDE_MONTO("COMP-400-306", 400, "identificacion.consumidor_final_excede_monto"),

    // Correo del receptor (uno o varios separados por coma)
    CORREO_INVALIDO("COMP-400-307", 400, "correo.invalido"),
    CORREOS_EXCEDEN_MAXIMO("COMP-400-308", 400, "correo.exceden_maximo"),
    CORREOS_REPETIDOS("COMP-400-309", 400, "correo.repetidos"),
    CORREOS_MUY_LARGOS("COMP-400-310", 400, "correo.muy_largos"),

    // Retenciones (Tablas 19 y 20) y documento sustento
    IMPUESTO_RETENER_NO_EXISTE("COMP-400-401", 400, "retencion.impuesto_no_existe"),
    CODIGO_RETENCION_NO_EXISTE("COMP-400-402", 400, "retencion.codigo_no_existe"),
    CODIGO_RETENCION_NO_VIGENTE("COMP-400-403", 400, "retencion.codigo_no_vigente"),
    PORCENTAJE_RETENER_NO_COINCIDE("COMP-400-404", 400, "retencion.porcentaje_no_coincide"),
    VALOR_RETENIDO_INCORRECTO("COMP-400-405", 400, "retencion.valor_retenido_incorrecto"),
    SUSTENTO_NO_EXISTE("COMP-400-406", 400, "retencion.sustento_no_existe"),
    FECHA_DOC_SUSTENTO_INVALIDA("COMP-400-407", 400, "retencion.fecha_doc_sustento_invalida"),
    FECHA_DOCUMENTO_INVALIDA("COMP-400-408", 400, "documento.fecha_invalida"),
    FECHA_DOC_SUSTENTO_FUTURA("COMP-400-409", 400, "documento.fecha_sustento_futura"),

    // Ítems
    ITEM_DADO_DE_BAJA("COMP-400-501", 400, "item.dado_de_baja"),
    LINEA_SIN_IMPUESTOS_NI_ITEM("COMP-400-502", 400, "item.linea_sin_impuestos_ni_item"),
    ITEM_NO_ENCONTRADO_EN_CATALOGO_LOCAL("COMP-400-503", 400, "item.no_encontrado_en_catalogo_local"),
    COMBUSTIBLE_SIN_PLACA("COMP-400-504", 400, "item.combustible_sin_placa"),

    // Empresa, establecimiento y punto de emisión
    ESTABLECIMIENTO_NO_REGISTRADO("COMP-400-601", 400, "empresa.establecimiento_no_registrado"),
    PUNTO_EMISION_NO_REGISTRADO("COMP-400-602", 400, "empresa.punto_emision_no_registrado"),
    AMBIENTE_INVALIDO("COMP-400-603", 400, "empresa.ambiente_invalido"),

    // Tipo de comprobante
    TIPO_COMPROBANTE_NO_SOPORTADO("COMP-400-801", 400, "documento.tipo_no_soportado"),
    TICKET_TIPO_NO_DISPONIBLE("COMP-400-811", 400, "ticket.tipo_no_disponible"),
    TICKET_PARAMETRO_INVALIDO("COMP-400-812", 400, "ticket.parametro_invalido"),

    // Reenvío del correo de un comprobante
    REENVIO_NO_AUTORIZADO("COMP-409-901", 409, "reenvio.no_autorizado"),
    REENVIO_SIN_CORREO("COMP-409-902", 409, "reenvio.sin_correo"),

    // Administración de catálogos (API /catalogos)
    COMPROBANTE_NO_ENCONTRADO("COMP-404-001", 404, "comprobante.no_encontrado"),
    CATALOGO_NO_ENCONTRADO("COMP-404-701", 404, "catalogo.no_encontrado"),
    FECHA_INVALIDA("COMP-400-701", 400, "catalogo.fecha_invalida"),
    CUERPO_OBLIGATORIO("COMP-400-702", 400, "catalogo.cuerpo_obligatorio"),
    CAMPO_DESCONOCIDO("COMP-400-703", 400, "catalogo.campo_desconocido"),
    CAMPOS_INVALIDOS("COMP-400-704", 400, "catalogo.campos_invalidos"),
    DATO_RECHAZADO_POR_BASE_DE_DATOS("COMP-400-705", 400, "catalogo.dato_rechazado_por_bd"),
    FILA_DE_CATALOGO_EXISTENTE("COMP-409-701", 409, "catalogo.fila_existente"),
    FILA_DE_CATALOGO_NO_ENCONTRADA("COMP-404-702", 404, "catalogo.fila_no_encontrada"),
    CLIENTE_NO_ENCONTRADO("COMP-404-801", 404, "cliente.no_encontrado"),
    CLIENTE_DUPLICADO("COMP-409-801", 409, "cliente.duplicado"),
    ANULACION_NO_PERMITIDA("COMP-409-931", 409, "anulacion.no_permitida"),
    ANULACION_FECHA_FUTURA("COMP-400-931", 400, "anulacion.fecha_futura"),
    ANULACION_CONSUMIDOR_FINAL("COMP-400-932", 400, "anulacion.consumidor_final"),
    ANULACION_FUERA_DE_PLAZO("COMP-400-933", 400, "anulacion.fuera_de_plazo"),
    ANULACION_SIN_ACEPTACION("COMP-400-934", 400, "anulacion.sin_aceptacion"),
    ANULACION_ANTES_DE_EMITIR("COMP-400-935", 400, "anulacion.antes_de_emitir"),
    REPORTE_RANGO_INVALIDO("COMP-400-941", 400, "reporte.rango_invalido"),
    // Detalles individuales de un CAMPOS_INVALIDOS
    CAMPO_OBLIGATORIO("COMP-400-711", 400, "campo.obligatorio"),
    CAMPO_LONGITUD("COMP-400-712", 400, "campo.longitud"),
    CAMPO_NUMERICO("COMP-400-713", 400, "campo.numerico"),
    CAMPO_FECHA("COMP-400-714", 400, "campo.fecha"),
    CAMPO_BOOLEANO("COMP-400-715", 400, "campo.booleano"),
    RANGO_FUERA_DE_LIMITES("COMP-400-716", 400, "campo.rango_fuera_de_limites"),
    VIGENCIA_INVERTIDA("COMP-400-717", 400, "campo.vigencia_invertida"),
    CAMPO_VALOR_NO_PERMITIDO("COMP-400-718", 400, "campo.valor_no_permitido"),
    PORCENTAJE_MAXIMO_MENOR_QUE_MINIMO("COMP-400-719", 400, "campo.tope_menor_que_minimo"),
    CATALOGO_REFERENCIA_NO_VIGENTE("COMP-400-720", 400, "campo.referencia_no_vigente"),
    XML_NO_CUMPLE_XSD("COMP-400-821", 400, "xml.no_cumple_xsd"),
    CAMPOS_ADICIONALES_NO_SERIALIZABLES("COMP-500-001", 500, "comprobante.campos_adicionales_no_serializables"),
    CAMPOS_ADICIONALES_NO_LEIBLES("COMP-500-002", 500, "comprobante.campos_adicionales_no_leibles"),
    DETALLES_ADICIONALES_NO_SERIALIZABLES("COMP-500-003", 500, "comprobante.detalles_adicionales_no_serializables"),
    DETALLES_ADICIONALES_NO_LEIBLES("COMP-500-004", 500, "comprobante.detalles_adicionales_no_leibles"),
    XML_NO_GENERADO("COMP-500-005", 500, "xml.no_generado"),
    RIDE_NO_GENERADO("COMP-500-006", 500, "ride.no_generado"),
    XSD_NO_ENCONTRADO("COMP-500-007", 500, "xsd.no_encontrado"),
    XSD_NO_COMPILABLE("COMP-500-008", 500, "xsd.no_compilable"),
    XSD_ERROR_DE_ENTRADA_SALIDA("COMP-500-009", 500, "xsd.error_entrada_salida"),
    COMANDO_DESCONOCIDO("COMP-400-831", 400, "comando.desconocido"),
    GUIA_INICIO_TRANSPORTE_NO_ES_LA_EMISION("COMP-400-841", 400, "guia.inicio_transporte_no_es_la_emision"),
    GUIA_FIN_TRANSPORTE_ANTES_DEL_INICIO("COMP-400-842", 400, "guia.fin_transporte_antes_del_inicio"),
    COMANDO_FUERA_DE_ORDEN("COMP-409-911", 409, "comando.fuera_de_orden"),

    // Idempotencia de la emisión (cabecera Idempotency-Key)
    IDEMPOTENCIA_CLAVE_REQUERIDA("COMP-400-851", 400, "idempotencia.clave_requerida"),
    IDEMPOTENCIA_CLAVE_INVALIDA("COMP-400-852", 400, "idempotencia.clave_invalida"),
    IDEMPOTENCIA_CLAVE_REUTILIZADA("COMP-422-851", 422, "idempotencia.clave_reutilizada"),
    PLAN_SIN_CUPO("COMP-402-001", 402, "plan.sin_cupo"),
    PLAN_NO_ENCONTRADO("COMP-404-851", 404, "plan.no_encontrado"),
    SUSCRIPCION_NO_ENCONTRADA("COMP-404-852", 404, "plan.suscripcion_no_encontrada"),
    EMISOR_PLANES_NO_REGISTRADO("COMP-404-853", 404, "plan.emisor_no_registrado"),
    EMISOR_PLANES_SIN_CONFIGURAR("COMP-409-851", 409, "plan.emisor_sin_configurar"),
    SUSCRIPCION_NO_ADMITE_PAGO("COMP-409-852", 409, "plan.suscripcion_no_admite_pago"),
    SUSCRIPCION_YA_ANULADA("COMP-409-853", 409, "plan.suscripcion_ya_anulada"),
    PAGO_SUSCRIPCION_FUERA_DE_SALDO("COMP-400-961", 400, "plan.pago_fuera_de_saldo"),
    PLAN_IVA_NO_VIGENTE("COMP-400-962", 400, "plan.iva_no_vigente"),
    PAGO_SUSCRIPCION_FECHA_FUTURA("COMP-400-963", 400, "plan.pago_fecha_futura"),

    IDEMPOTENCIA_EN_CURSO("COMP-409-921", 409, "idempotencia.en_curso"),

    // Nota de crédito y de débito contra el documento que modifican
    DOCUMENTO_MODIFICADO_NUMERO_INVALIDO("COMP-400-861", 400, "documento_modificado.numero_invalido"),
    DOCUMENTO_MODIFICADO_FECHA_FUTURA("COMP-400-862", 400, "documento_modificado.fecha_futura"),
    DOCUMENTO_MODIFICADO_NO_AUTORIZADO("COMP-400-863", 400, "documento_modificado.no_autorizado"),
    DOCUMENTO_MODIFICADO_FECHA_NO_COINCIDE("COMP-400-864", 400, "documento_modificado.fecha_no_coincide"),
    NC_EXCEDE_VALOR_DEL_DOCUMENTO("COMP-400-865", 400, "nc.excede_valor_del_documento"),
    DEVOLUCION_SIN_FACTURA_EN_EL_SISTEMA("COMP-400-866", 400, "devolucion.sin_factura_en_el_sistema"),
    DEVOLUCION_LINEA_SIN_ITEM("COMP-400-867", 400, "devolucion.linea_sin_item"),
    DEVOLUCION_EXCEDE_LO_VENDIDO("COMP-400-868", 400, "devolucion.excede_lo_vendido"),
    NOTA_CREDITO_A_CONSUMIDOR_FINAL("COMP-400-869", 400, "nota_credito.consumidor_final");

    private final String codigo;
    private final int estadoHttp;
    private final String claveMensaje;

    CodigoError(String codigo, int estadoHttp, String claveMensaje) {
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
