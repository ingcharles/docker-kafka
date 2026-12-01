package com.facturacion.orquestacion.infrastructure.inbox;

import java.util.UUID;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Uni;

import com.facturacion.orquestacion.domain.port.MensajesProcesados;

/** Adaptador del puerto {@link MensajesProcesados}: tabla de mensajes procesados. */
@ApplicationScoped
public class InboxMensajesProcesados implements MensajesProcesados {

    private final MensajeProcesadoRepository repository;

    @Inject
    public InboxMensajesProcesados(MensajeProcesadoRepository repository) {
        this.repository = repository;
    }

    @Override
    public Uni<Boolean> esMensajeProcesado(UUID mensajeId) {
        return repository.esMensajeProcesado(mensajeId);
    }

    @Override
    public Uni<Void> marcarProcesado(UUID mensajeId) {
        return repository.persist(MensajeProcesadoEntity.of(mensajeId)).replaceWithVoid();
    }
}
