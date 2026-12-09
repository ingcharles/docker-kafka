package com.facturacion.comprobantes.infrastructure.messaging.consumer;

import io.quarkus.kafka.client.serialization.ObjectMapperSerializer;

import com.facturacion.comprobantes.application.event.RepublicarContableCommand;

/** La estrategia dead-letter-queue del canal {@code comprobante-contable-comandos-in} la necesita por convención de nombres. */
public class RepublicarContableCommandSerializer extends ObjectMapperSerializer<RepublicarContableCommand> {
}
