package com.facturacion.comprobantes.infrastructure.messaging.consumer;

import io.quarkus.kafka.client.serialization.ObjectMapperDeserializer;

import com.facturacion.comprobantes.application.event.RepublicarContableCommand;

public class RepublicarContableCommandDeserializer extends ObjectMapperDeserializer<RepublicarContableCommand> {

    public RepublicarContableCommandDeserializer() {
        super(RepublicarContableCommand.class);
    }
}
