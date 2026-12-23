package com.facturacion.orquestacion.domain.model.enums;

/** Qué representa un paso del historial de la saga. */
public enum EstadoPasoSaga {
    /** Evento recibido de otro servicio. */
    RECIBIDO,
    /** Comando enviado a otro servicio. */
    ENVIADO,
    /** Anotación de auditoría sin mensaje de Kafka (reintento automático del watchdog, por ejemplo). */
    NOTA
}
