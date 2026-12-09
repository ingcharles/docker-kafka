package com.facturacion.comprobantes.shared.constant;

public final class ConstantesMensajeria {

    public static final String COMPROBANTE_EVENTS_TOPIC = "facturacion.comprobante.eventos.v1";

    public static final String EVENT_TYPE_COMPROBANTE_CREADO = "ComprobanteCreado";
    public static final String EVENT_TYPE_COMPROBANTE_AUTORIZADO = "ComprobanteAutorizado";

    // Tópico contable (lo consume contabilidad-service): eventos fiscales completos, sin RIDE ni XML.
    public static final String COMPROBANTE_CONTABLE_EVENTS_TOPIC = "facturacion.comprobante.contable.eventos.v1";
    public static final String COMPROBANTE_CONTABLE_COMANDOS_TOPIC = "facturacion.comprobante.contable.comandos.v1";
    public static final String EVENT_TYPE_COMPROBANTE_CONTABILIZABLE = "ComprobanteContabilizable";
    public static final String EVENT_TYPE_COMPROBANTE_ANULADO = "ComprobanteAnulado";
    public static final String EVENT_TYPE_CONTROL_COMPROBANTES = "ControlComprobantes";
    public static final String COMANDO_REPUBLICAR_CONTABLE = "REPUBLICAR_CONTABLE";
    /** Versión del contrato del evento contable (entero; un campo opcional nuevo no la sube). */
    public static final int SCHEMA_VERSION_CONTABLE = 1;
    /** version del evento: 1 = ComprobanteContabilizable, 2 = ComprobanteAnulado (repite el cuerpo). */
    public static final int VERSION_EVENTO_CONTABILIZABLE = 1;
    public static final int VERSION_EVENTO_ANULADO = 2;

    // Comandos que puede mandar el orquestador vía facturacion.comprobante.comandos.v1
    public static final String COMANDO_MARCAR_FIRMADO = "MARCAR_FIRMADO";
    public static final String COMANDO_MARCAR_FIRMA_FALLIDA = "MARCAR_FIRMA_FALLIDA";
    public static final String COMANDO_MARCAR_AUTORIZADO = "MARCAR_AUTORIZADO";
    public static final String COMANDO_MARCAR_NO_AUTORIZADO = "MARCAR_NO_AUTORIZADO";
    public static final String COMANDO_MARCAR_NOTIFICADO = "MARCAR_NOTIFICADO";
    public static final String COMANDO_REENVIAR_NOTIFICACION = "REENVIAR_NOTIFICACION";
    public static final String COMANDO_MARCAR_STOCK_INSUFICIENTE = "MARCAR_STOCK_INSUFICIENTE";

    private ConstantesMensajeria() {
    }
}
