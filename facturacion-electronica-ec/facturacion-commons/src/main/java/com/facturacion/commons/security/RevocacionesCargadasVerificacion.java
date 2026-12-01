package com.facturacion.commons.security;

import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.atomic.AtomicBoolean;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.apache.kafka.common.TopicPartition;
import org.eclipse.microprofile.health.HealthCheckResponse;
import org.eclipse.microprofile.health.Readiness;

import io.smallrye.health.api.AsyncHealthCheck;
import io.smallrye.mutiny.Uni;
import io.smallrye.reactive.messaging.kafka.KafkaClientService;
import io.smallrye.reactive.messaging.kafka.KafkaConsumer;

/**
 * Mantiene al pod fuera de servicio hasta que terminó de releer las revocaciones de api-keys: sin esto, un pod nuevo
 * aceptaría una api-key revocada mientras {@link RevocacionApiKeysConsumer} todavía recorre el tópico. Está listo cuando
 * el canal tiene particiones asignadas y su posición alcanzó el final del tópico; una vez listo no vuelve a evaluar.
 * <p>
 * La posición cuenta mensajes leídos, no necesariamente aplicados: queda una ventana mínima entre la lectura y la carga
 * en {@link RevocacionApiKeys}.
 */
@Readiness
@ApplicationScoped
public class RevocacionesCargadasVerificacion implements AsyncHealthCheck {

    static final String CANAL_REVOCACIONES = "apikey-revocaciones-in";
    static final String NOMBRE_VERIFICACION = "revocaciones-cargadas";

    private final AtomicBoolean cargadas = new AtomicBoolean();

    @Inject
    KafkaClientService clientesKafka;

    @Override
    public Uni<HealthCheckResponse> call() {
        if (cargadas.get()) {
            return Uni.createFrom().item(HealthCheckResponse.up(NOMBRE_VERIFICACION));
        }
        KafkaConsumer<Object, Object> consumidor = clientesKafka.getConsumer(CANAL_REVOCACIONES);
        if (consumidor == null) {
            return Uni.createFrom().item(HealthCheckResponse.down(NOMBRE_VERIFICACION));
        }
        return consumidor.runOnPollingThread(cliente -> {
                Set<TopicPartition> particiones = cliente.assignment();
                Map<TopicPartition, Long> finales = cliente.endOffsets(particiones);
                Map<TopicPartition, Long> posiciones = new HashMap<>();
                particiones.forEach(particion -> posiciones.put(particion, cliente.position(particion)));
                return esLecturaCompleta(posiciones, finales);
            })
            .map(alDia -> {
                cargadas.set(alDia);
                return HealthCheckResponse.named(NOMBRE_VERIFICACION).status(alDia).build();
            })
            .onFailure().recoverWithItem(() -> HealthCheckResponse.down(NOMBRE_VERIFICACION));
    }

    /**
     * Sin particiones asignadas todavía no hay nada leído (el canal aún no se unió al grupo): no está completa. Con
     * particiones, lo está cuando cada posición llegó al final de su partición.
     */
    static boolean esLecturaCompleta(Map<TopicPartition, Long> posiciones, Map<TopicPartition, Long> finales) {
        if (posiciones.isEmpty()) {
            return false;
        }
        return posiciones.entrySet().stream()
            .allMatch(entrada -> entrada.getValue() >= finales.getOrDefault(entrada.getKey(), Long.MAX_VALUE));
    }
}
