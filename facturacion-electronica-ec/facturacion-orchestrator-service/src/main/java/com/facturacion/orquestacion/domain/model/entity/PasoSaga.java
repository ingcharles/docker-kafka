package com.facturacion.orquestacion.domain.model.entity;

import java.time.Instant;
import java.util.UUID;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.orquestacion.domain.model.enums.EstadoPasoSaga;
import com.facturacion.orquestacion.domain.service.NombrePasoSaga;

/**
 * Una fila por cada evento recibido o comando enviado — la línea de tiempo
 * de auditoría de la saga. Las filas SENT conservan {@code topic}/{@code payload}
 * (los bytes exactos que se mandaron al outbox) para que
 * {@code POST /sagas/{comprobanteId}/retry} pueda volver a publicar
 * exactamente el mismo contenido — con el mismo eventId incrustado — en
 * vez de generar un comando nuevo que la idempotencia del servicio destino
 * no reconocería como un reintento.
 */
public class PasoSaga {

    private UUID id;
    private UUID sagaId;
    private String stepName;
    private String status;
    private String topic;
    private String payload;
    private Instant createdAt;

    public PasoSaga() {
    }

    public static PasoSaga crearRecibido(UUID sagaId, String stepName) {
        PasoSaga step = new PasoSaga();
        step.id = UuidV7.generar();
        step.sagaId = sagaId;
        step.stepName = NombrePasoSaga.normalizar(stepName);
        step.status = EstadoPasoSaga.RECIBIDO.name();
        step.createdAt = Instant.now();
        return step;
    }

    /**
     * Anotación de auditoría sin mensaje de Kafka asociado (p. ej. un reintento automático del watchdog).
     * {@code codigo} es corto (va en {@code step_name}, varchar(100)); el {@code detalle}, que puede ser largo, va en
     * {@code payload} (text). Un detalle largo en step_name hacía fallar toda la transacción del watchdog.
     */
    public static PasoSaga crearNota(UUID sagaId, String codigo, String detalle) {
        PasoSaga step = new PasoSaga();
        step.id = UuidV7.generar();
        step.sagaId = sagaId;
        step.stepName = codigo;
        step.status = EstadoPasoSaga.NOTA.name();
        step.payload = detalle;
        step.createdAt = Instant.now();
        return step;
    }

    public static PasoSaga crearEnviado(UUID sagaId, String stepName, String topic, String payload) {
        PasoSaga step = new PasoSaga();
        step.id = UuidV7.generar();
        step.sagaId = sagaId;
        step.stepName = NombrePasoSaga.normalizar(stepName);
        step.status = EstadoPasoSaga.ENVIADO.name();
        step.topic = topic;
        step.payload = payload;
        step.createdAt = Instant.now();
        return step;
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public UUID getSagaId() {
        return sagaId;
    }

    public void setSagaId(UUID sagaId) {
        this.sagaId = sagaId;
    }

    public String getStepName() {
        return stepName;
    }

    public void setStepName(String stepName) {
        this.stepName = stepName;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getTopic() {
        return topic;
    }

    public void setTopic(String topic) {
        this.topic = topic;
    }

    public String getPayload() {
        return payload;
    }

    public void setPayload(String payload) {
        this.payload = payload;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }
}
