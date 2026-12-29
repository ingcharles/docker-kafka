package com.facturacion.orquestacion.application.service;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.eclipse.microprofile.config.inject.ConfigProperty;

import org.jboss.logging.Logger;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.Uni;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.error.Mensajes;
import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorInternoException;
import com.facturacion.commons.json.SerializadorJson;
import com.facturacion.commons.paging.Orden;
import com.facturacion.orquestacion.application.event.ActualizarComprobanteCommand;
import com.facturacion.orquestacion.application.event.ComprobanteEventMessage;
import com.facturacion.orquestacion.application.event.ComprobanteFirmadoEventMessage;
import com.facturacion.orquestacion.application.event.EnviarComprobanteCommand;
import com.facturacion.orquestacion.application.event.FirmarComprobanteCommand;
import com.facturacion.orquestacion.application.event.NotificacionResultadoEventMessage;
import com.facturacion.orquestacion.application.event.SriResultadoEventMessage;
import com.facturacion.orquestacion.application.event.StockCommandMessage;
import com.facturacion.orquestacion.application.event.StockEventMessage;
import com.facturacion.orquestacion.domain.model.entity.InstanciaSaga;
import com.facturacion.orquestacion.domain.model.entity.PasoSaga;
import com.facturacion.orquestacion.domain.model.enums.EstadoSaga;
import com.facturacion.orquestacion.domain.model.vo.FiltroSagas;
import com.facturacion.orquestacion.domain.service.NumeroComprobante;
import com.facturacion.orquestacion.domain.port.EventoSaliente;
import com.facturacion.orquestacion.domain.port.EventosSalientes;
import com.facturacion.orquestacion.domain.port.MensajesProcesados;
import com.facturacion.orquestacion.domain.repository.InstanciaSagaRepository;
import com.facturacion.orquestacion.domain.repository.PasoSagaRepository;
import com.facturacion.orquestacion.domain.service.PoliticaReenvioNotificacion;
import com.facturacion.orquestacion.domain.service.PoliticaReintentoSaga;
import com.facturacion.orquestacion.shared.constant.ConstantesMensajeria;
import com.facturacion.orquestacion.shared.error.CodigoError;
import com.facturacion.orquestacion.shared.error.OrquestacionError;

/**
 * La única pieza de todo el sistema que conoce la saga completa. Todos los
 * manejadores siguen la misma estructura:
 * revisar el inbox, aplicar la transición de estado (que no hace nada si la
 * saga no está en el estado de origen esperado — por ejemplo, un evento
 * duplicado después de un reintento de Kafka), emitir lo que corresponda a
 * continuación, y marcar el inbox.
 * <p>
 * Acá casi no hay compensación (solo la reserva de stock): firmar,
 * enviar al SRI y notificar no tienen efecto colateral que deshacer, y una
 * vez que el SRI autoriza, el comprobante es legalmente válido pase lo que
 * pase después (una notificación fallida no revierte nada — ver
 * {@link #procesarNotificacionFallida}).
 */
@ApplicationScoped
public class OrquestadorSagaService {

    private static final Logger LOG = Logger.getLogger(OrquestadorSagaService.class);

    /** Código de la nota que guarda el comando de firma mientras se espera la reserva de stock. */
    private static final String NOTA_FIRMA_PENDIENTE = "FIRMA_PENDIENTE";
    /** Nota con el movimiento de inventario que sale cuando el SRI autorice. */
    private static final String NOTA_MOVIMIENTO_PENDIENTE = "MOVIMIENTO_PENDIENTE";

    private final InstanciaSagaRepository instanciaSagaRepository;
    private final PasoSagaRepository pasoSagaRepository;
    private final EventosSalientes salientes;
    private final MensajesProcesados mensajesProcesados;
    private final ObjectMapper objectMapper;
    private final boolean descuentoInventarioHabilitado;

    @Inject
    public OrquestadorSagaService(InstanciaSagaRepository instanciaSagaRepository,
            PasoSagaRepository pasoSagaRepository, EventosSalientes salientes,
            MensajesProcesados mensajesProcesados, ObjectMapper objectMapper,
            @ConfigProperty(name = "orquestacion.inventario.descuento.habilitado") boolean descuentoInventarioHabilitado) {
        this.instanciaSagaRepository = instanciaSagaRepository;
        this.pasoSagaRepository = pasoSagaRepository;
        this.salientes = salientes;
        this.mensajesProcesados = mensajesProcesados;
        this.objectMapper = objectMapper;
        this.descuentoInventarioHabilitado = descuentoInventarioHabilitado;
    }

    @WithTransaction
    public Uni<ResultadoEvento> procesarEventoComprobante(ComprobanteEventMessage event) {
        // ComprobanteAutorizado también viaja por este tópico, pero lo
        // consume directo notificacion-service — acá se ignora sin más.
        if (ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO.equals(event.eventType())) {
            return procesarAnulacion(event);
        }
        if (!ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CREADO.equals(event.eventType())) {
            return Uni.createFrom().item(ResultadoEvento.IGNORADO_TIPO);
        }
        return ejecutarSiNoProcesado(event.eventId(), () -> {
            boolean notificacionEsperada = !Boolean.FALSE.equals(event.notificacionEsperada());
            FirmarComprobanteCommand firmar = new FirmarComprobanteCommand(UUID.randomUUID(), event.comprobanteId(),
                event.empresaRuc(), event.xmlGenerado(), Instant.now());

            if (esDescuentoDeInventarioRequerido(event)) {
                return iniciarConReservaDeStock(event, notificacionEsperada, firmar);
            }
            InstanciaSaga saga = InstanciaSaga.iniciar(event.comprobanteId(), event.empresaRuc(), event.claveAcceso(),
                event.ambiente(), notificacionEsperada);
            return instanciaSagaRepository.persist(saga)
                .chain(() -> registrarRecibido(event.comprobanteId(), ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CREADO))
                .chain(() -> guardarMovimientoPendiente(event))
                .chain(() -> emitir(event.comprobanteId(), "FirmarComprobante", ConstantesMensajeria.FIRMA_COMMANDS_TOPIC,
                    firmar))
                .replaceWith(ResultadoEvento.APLICADO);
        });
    }

    // --- Inventario (solo con orquestacion.inventario.descuento.habilitado=true) -------------------------------

    /** Solo las facturas (ventas) con al menos una línea que apunte a un ítem de inventario descuentan stock. */
    private boolean esDescuentoDeInventarioRequerido(ComprobanteEventMessage event) {
        return descuentoInventarioHabilitado
            && ConstantesMensajeria.TIPO_COMPROBANTE_FACTURA.equals(event.tipoComprobante())
            && event.items() != null && !event.items().isEmpty();
    }

    /**
     * La nota de crédito (mercadería devuelta) y la liquidación de compra (mercadería que entra) mueven inventario solo
     * cuando el SRI autoriza: el comando queda guardado como nota de la saga hasta entonces.
     */
    private Uni<Void> guardarMovimientoPendiente(ComprobanteEventMessage event) {
        String tipoComando = obtenerComandoAlAutorizar(event.tipoComprobante());
        if (!descuentoInventarioHabilitado || tipoComando == null || event.items() == null || event.items().isEmpty()) {
            return Uni.createFrom().voidItem();
        }
        StockCommandMessage movimiento = new StockCommandMessage(UUID.randomUUID(), tipoComando, event.comprobanteId(),
            event.empresaRuc(), event.items(), NumeroComprobante.desdeClaveAcceso(event.claveAcceso()),
            event.comprobanteOrigenId(), Instant.now());
        return pasoSagaRepository.persist(PasoSaga.crearNota(event.comprobanteId(), NOTA_MOVIMIENTO_PENDIENTE,
            SerializadorJson.serializarAJson(objectMapper, movimiento))).replaceWithVoid();
    }

    private static String obtenerComandoAlAutorizar(String tipoComprobante) {
        if (ConstantesMensajeria.TIPO_COMPROBANTE_NOTA_CREDITO.equals(tipoComprobante)) {
            return ConstantesMensajeria.COMANDO_STOCK_DEVOLVER;
        }
        return ConstantesMensajeria.TIPO_COMPROBANTE_LIQUIDACION_COMPRA.equals(tipoComprobante)
            ? ConstantesMensajeria.COMANDO_STOCK_INGRESAR
            : null;
    }

    private Uni<Void> emitirMovimientoPendiente(UUID comprobanteId) {
        return pasoSagaRepository.findUltimaNota(comprobanteId, NOTA_MOVIMIENTO_PENDIENTE)
            .onItem().transformToUni(nota -> {
                if (nota == null) {
                    return Uni.createFrom().voidItem();
                }
                StockCommandMessage movimiento = leerJson(nota.getPayload(), StockCommandMessage.class);
                return emitir(comprobanteId, "Stock" + movimiento.tipoComando(),
                    ConstantesMensajeria.INVENTARIO_COMMANDS_TOPIC, movimiento);
            });
    }

    /** Comprobante anulado: inventario deshace lo que ese comprobante haya movido (si no movió nada, no hace nada). */
    private Uni<ResultadoEvento> procesarAnulacion(ComprobanteEventMessage event) {
        if (!descuentoInventarioHabilitado) {
            return Uni.createFrom().item(ResultadoEvento.IGNORADO_TIPO);
        }
        return ejecutarSiNoProcesado(event.eventId(), () -> {
            StockCommandMessage reversar = new StockCommandMessage(UUID.randomUUID(),
                ConstantesMensajeria.COMANDO_STOCK_REVERSAR, event.comprobanteId(), event.empresaRuc(), List.of(),
                NumeroComprobante.desdeClaveAcceso(event.claveAcceso()), null, Instant.now());
            return registrarRecibido(event.comprobanteId(), ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_ANULADO)
                .chain(() -> emitir(event.comprobanteId(), "StockREVERSAR",
                    ConstantesMensajeria.INVENTARIO_COMMANDS_TOPIC, reversar))
                .replaceWith(ResultadoEvento.APLICADO);
        });
    }

    /**
     * Empieza por RESERVAR el stock. El comando de firma ya armado queda guardado como nota de la saga y sale cuando
     * inventario confirma la reserva ({@link #procesarStockReservado}): así el XML no hace falta volver a pedirlo.
     */
    private Uni<ResultadoEvento> iniciarConReservaDeStock(ComprobanteEventMessage event, boolean notificacionEsperada,
            FirmarComprobanteCommand firmar) {
        InstanciaSaga saga = InstanciaSaga.iniciarConReservaDeStock(event.comprobanteId(), event.empresaRuc(),
            event.claveAcceso(), event.ambiente(), notificacionEsperada);
        StockCommandMessage reservar = new StockCommandMessage(UUID.randomUUID(),
            ConstantesMensajeria.COMANDO_STOCK_RESERVAR, event.comprobanteId(), event.empresaRuc(), event.items(),
            NumeroComprobante.desdeClaveAcceso(event.claveAcceso()), null, Instant.now());
        return instanciaSagaRepository.persist(saga)
            .chain(() -> registrarRecibido(event.comprobanteId(), ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_CREADO))
            .chain(() -> pasoSagaRepository.persist(PasoSaga.crearNota(event.comprobanteId(), NOTA_FIRMA_PENDIENTE,
                SerializadorJson.serializarAJson(objectMapper, firmar))))
            .chain(() -> emitir(event.comprobanteId(), "ReservarStock", ConstantesMensajeria.INVENTARIO_COMMANDS_TOPIC,
                reservar))
            .replaceWith(ResultadoEvento.APLICADO);
    }

    @WithTransaction
    public Uni<ResultadoEvento> procesarEventoStock(StockEventMessage event) {
        return ejecutarSiNoProcesado(event.eventId(), () -> registrarRecibido(event.comprobanteId(), event.eventType())
            .chain(() -> switch (event.eventType()) {
                case ConstantesMensajeria.EVENT_TYPE_STOCK_RESERVADO -> procesarStockReservado(event.comprobanteId());
                case ConstantesMensajeria.EVENT_TYPE_STOCK_NO_DISPONIBLE ->
                    procesarStockNoDisponible(event.comprobanteId(), event.itemsInsuficientes());
                // StockConfirmado / StockLiberado: respuestas informativas, solo quedan en la bitácora.
                default -> Uni.createFrom().item(ResultadoEvento.IGNORADO_TIPO);
            }));
    }

    /** Stock reservado: ahora sí sale el comando de firma que se dejó guardado al crear la saga. */
    private Uni<ResultadoEvento> procesarStockReservado(UUID comprobanteId) {
        return instanciaSagaRepository.transicionarEstado(comprobanteId, EstadoSaga.STOCK_RESERVADO, null,
                EstadoSaga.STOCK_PENDIENTE, EstadoSaga.EXPIRADA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                return pasoSagaRepository.findUltimaNota(comprobanteId, NOTA_FIRMA_PENDIENTE)
                    .onItem().transformToUni(nota -> {
                        if (nota == null) {
                            return Uni.<ResultadoEvento>createFrom().failure(new ConflictoException(OrquestacionError.SAGA_SIN_COMANDO_DE_FIRMA_PENDIENTE, comprobanteId));
                        }
                        return emitir(comprobanteId, "FirmarComprobante", ConstantesMensajeria.FIRMA_COMMANDS_TOPIC,
                            leerJson(nota.getPayload(), FirmarComprobanteCommand.class))
                            .replaceWith(ResultadoEvento.APLICADO);
                    });
            });
    }

    /** Sin stock: inventario ya devolvió lo reservado de más, no hay nada que liberar. El comprobante queda terminal. */
    private Uni<ResultadoEvento> procesarStockNoDisponible(UUID comprobanteId, List<UUID> itemsInsuficientes) {
        String motivo = "Stock insuficiente en inventario para los ítems: "
            + (itemsInsuficientes == null ? "(sin detalle)" : itemsInsuficientes.stream().map(UUID::toString)
                .collect(Collectors.joining(", ")));
        return instanciaSagaRepository.transicionarEstado(comprobanteId, EstadoSaga.STOCK_NO_DISPONIBLE, motivo,
                EstadoSaga.STOCK_PENDIENTE, EstadoSaga.EXPIRADA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                ActualizarComprobanteCommand command = new ActualizarComprobanteCommand(UUID.randomUUID(),
                    comprobanteId, ConstantesMensajeria.COMANDO_MARCAR_STOCK_INSUFICIENTE, null, null, null, null,
                    motivo, Instant.now());
                return emitir(comprobanteId, ConstantesMensajeria.COMANDO_MARCAR_STOCK_INSUFICIENTE,
                    ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, command)
                    .replaceWith(ResultadoEvento.APLICADO);
            });
    }

    /** CONFIRMAR (autorizado: escribe el kardex) o LIBERAR (fallido: devuelve la reserva); ambos idempotentes. */
    private Uni<Void> emitirComandoDeStock(InstanciaSaga saga, String tipoComando) {
        if (!saga.isUsaStock()) {
            return Uni.createFrom().voidItem();
        }
        StockCommandMessage command = new StockCommandMessage(UUID.randomUUID(), tipoComando, saga.getId(),
            saga.getEmpresaRuc(), List.of(), NumeroComprobante.desdeClaveAcceso(saga.getClaveAcceso()), null, Instant.now());
        return emitir(saga.getId(), "Stock" + tipoComando, ConstantesMensajeria.INVENTARIO_COMMANDS_TOPIC, command);
    }

    @WithTransaction
    public Uni<ResultadoEvento> procesarEventoFirma(ComprobanteFirmadoEventMessage event) {
        return ejecutarSiNoProcesado(event.eventId(), () -> registrarRecibido(event.comprobanteId(), event.eventType())
            .chain(() -> switch (event.eventType()) {
                case ConstantesMensajeria.EVENT_TYPE_COMPROBANTE_FIRMADO -> procesarComprobanteFirmado(event);
                case ConstantesMensajeria.EVENT_TYPE_FIRMA_FALLIDA ->
                    procesarFirmaFallida(event.comprobanteId(), event.motivoError());
                default -> Uni.createFrom().item(ResultadoEvento.IGNORADO_TIPO);
            }));
    }

    @WithTransaction
    public Uni<ResultadoEvento> procesarEventoSri(SriResultadoEventMessage event) {
        return ejecutarSiNoProcesado(event.eventId(), () -> registrarRecibido(event.comprobanteId(), event.eventType())
            .chain(() -> switch (event.eventType()) {
                case ConstantesMensajeria.EVENT_TYPE_SRI_AUTORIZADO -> procesarSriAutorizado(event);
                case ConstantesMensajeria.EVENT_TYPE_SRI_NO_AUTORIZADO ->
                    procesarSriRechazo(event, EstadoSaga.NO_AUTORIZADO, ConstantesMensajeria.COMANDO_MARCAR_NO_AUTORIZADO);
                case ConstantesMensajeria.EVENT_TYPE_SRI_RECHAZADO_RECEPCION ->
                    procesarSriRechazo(event, EstadoSaga.RECHAZADO_RECEPCION,
                        ConstantesMensajeria.COMANDO_MARCAR_NO_AUTORIZADO);
                // SriRecibido: solo queda registrado en la bitácora, no dispara ninguna
                // transición — el poller de autorización sigue trabajando por su cuenta.
                default -> Uni.createFrom().item(ResultadoEvento.IGNORADO_TIPO);
            }));
    }

    @WithTransaction
    public Uni<ResultadoEvento> procesarEventoNotificacion(NotificacionResultadoEventMessage event) {
        return ejecutarSiNoProcesado(event.eventId(), () -> registrarRecibido(event.comprobanteId(), event.eventType())
            .chain(() -> switch (event.eventType()) {
                case ConstantesMensajeria.EVENT_TYPE_NOTIFICACION_ENVIADA -> procesarNotificacionEnviada(event.comprobanteId());
                case ConstantesMensajeria.EVENT_TYPE_NOTIFICACION_FALLIDA ->
                    procesarNotificacionFallida(event.comprobanteId(), event.motivoError());
                default -> Uni.createFrom().item(ResultadoEvento.IGNORADO_TIPO);
            }));
    }

    /**
     * Reenvío masivo de correos: las sagas de la empresa en NOTIFICACION_FALLIDA (hasta {@code limite}) vuelven a
     * AUTORIZADO (esperan la notificación, así una segunda llamada no las reenvía otra vez) y a cada una se le pide a
     * comprobantes-service que vuelva a publicar ComprobanteAutorizado. El resultado vuelve por el camino normal:
     * NotificacionEnviada la lleva a NOTIFICADO y NotificacionFallida de nuevo a NOTIFICACION_FALLIDA, con el motivo
     * nuevo.
     *
     * @return cuántas sagas se mandaron a reenviar
     */
    @WithTransaction
    public Uni<Integer> reenviarNotificacionesFallidas(String empresaRuc, int limite) {
        return instanciaSagaRepository.findPaged(0, limite,
                new FiltroSagas(empresaRuc, EstadoSaga.NOTIFICACION_FALLIDA, null, null, null),
                List.of(new Orden("createdAt", true)))
            .onItem().transformToUni(pagina -> Multi.createFrom().iterable(pagina.items())
                .onItem().transformToUniAndConcatenate(saga -> solicitarReenvio(saga.getId()))
                .collect().with(Collectors.summingInt(solicitada -> solicitada ? 1 : 0)));
    }

    private Uni<Boolean> solicitarReenvio(UUID comprobanteId) {
        return instanciaSagaRepository.transicionarEstado(comprobanteId, EstadoSaga.AUTORIZADO, null,
                EstadoSaga.NOTIFICACION_FALLIDA)
            .onItem().transformToUni(saga -> saga == null
                ? Uni.createFrom().item(false)
                : emitirComandoDeReenvio(comprobanteId).replaceWith(true));
    }

    /** Registra (outbox) el comando que le pide a comprobantes-service volver a publicar el comprobante autorizado. */
    private Uni<Void> emitirComandoDeReenvio(UUID comprobanteId) {
        ActualizarComprobanteCommand command = new ActualizarComprobanteCommand(UUID.randomUUID(),
            comprobanteId, ConstantesMensajeria.COMANDO_REENVIAR_NOTIFICACION, null, null, null, null, null,
            Instant.now());
        return emitir(comprobanteId, ConstantesMensajeria.COMANDO_REENVIAR_NOTIFICACION,
            ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, command);
    }

    /**
     * Ids de las sagas que el job de reenvío automático debe atender (ver {@link PoliticaReenvioNotificacion}), a lo
     * más {@code lote}. Solo lectura y en su propia sesión: se cierra antes de empezar a escribir, y cada saga se
     * procesa después en su PROPIA transacción ({@link #reenviarNotificacionAutomaticamente}), igual que el watchdog.
     */
    @WithSession
    public Uni<List<UUID>> listarIdsParaReenvioAutomatico(PoliticaReenvioNotificacion.Plazos plazos, int lote) {
        Instant ahora = Instant.now();
        return instanciaSagaRepository.findPendientesDeNotificacion(ahora.minus(plazos.esperaMinima()),
                ahora.minus(plazos.plazoRespuesta()), plazos.maxIntentos(), lote)
            .map(sagas -> sagas.stream()
                .filter(saga -> !PoliticaReenvioNotificacion.Accion.ESPERAR.equals(PoliticaReenvioNotificacion.decidir(saga, ahora, plazos)))
                .map(InstanciaSaga::getId)
                .collect(Collectors.toList()));
    }

    /**
     * Atiende UNA saga del reenvío automático en una transacción corta: vuelve a leerla y a decidir (si algo la movió
     * mientras tanto, no hace nada) y, según la política, o cuenta un intento y pide el reenvío del correo, o da por
     * perdido el resultado y la devuelve a NOTIFICACION_FALLIDA. Todo es compare-and-set sobre el estado, así que dos
     * instancias del job, o el job y un reenvío manual, no duplican el envío. El comando sale por el outbox en la misma
     * transacción: o se registran el cambio de estado y el comando, o ninguno de los dos.
     *
     * @return la acción que se aplicó ({@code ESPERAR} si no hizo nada)
     */
    @WithTransaction
    public Uni<PoliticaReenvioNotificacion.Accion> reenviarNotificacionAutomaticamente(UUID comprobanteId,
            PoliticaReenvioNotificacion.Plazos plazos) {
        return instanciaSagaRepository.findById(comprobanteId).onItem().transformToUni(saga -> {
            if (saga == null) {
                return Uni.createFrom().item(PoliticaReenvioNotificacion.Accion.ESPERAR);
            }
            return switch (PoliticaReenvioNotificacion.decidir(saga, Instant.now(), plazos)) {
                case ESPERAR -> Uni.createFrom().item(PoliticaReenvioNotificacion.Accion.ESPERAR);
                case REENVIAR -> reenviarYContar(saga, plazos);
                case DAR_POR_SIN_RESPUESTA -> darPorSinRespuesta(saga, plazos);
            };
        });
    }

    private Uni<PoliticaReenvioNotificacion.Accion> reenviarYContar(InstanciaSaga saga,
            PoliticaReenvioNotificacion.Plazos plazos) {
        UUID id = saga.getId();
        return instanciaSagaRepository.registrarReenvioAutomatico(id, plazos.maxIntentos())
            .onItem().transformToUni(actualizada -> {
                if (actualizada == null) {
                    return Uni.createFrom().item(PoliticaReenvioNotificacion.Accion.ESPERAR);
                }
                // El contador de "saga" es el anterior al UPDATE (la sesión conserva la instancia ya cargada).
                String nota = Mensajes.obtenerTexto(CodigoError.REENVIO_AUTOMATICO_NOTIFICACION,
                    saga.getReintentosNotificacion() + 1, plazos.maxIntentos());
                return pasoSagaRepository.persist(PasoSaga.crearNota(id, CodigoError.REENVIO_AUTOMATICO_NOTIFICACION.codigo(), nota))
                    .chain(() -> emitirComandoDeReenvio(id))
                    .replaceWith(PoliticaReenvioNotificacion.Accion.REENVIAR);
            });
    }

    private Uni<PoliticaReenvioNotificacion.Accion> darPorSinRespuesta(InstanciaSaga saga,
            PoliticaReenvioNotificacion.Plazos plazos) {
        UUID id = saga.getId();
        String motivo = Mensajes.obtenerTexto(CodigoError.NOTIFICACION_SIN_RESPUESTA, plazos.plazoRespuesta().toMinutes());
        return instanciaSagaRepository.transicionarEstado(id, EstadoSaga.NOTIFICACION_FALLIDA, motivo, EstadoSaga.AUTORIZADO)
            .onItem().transformToUni(actualizada -> actualizada == null
                ? Uni.createFrom().item(PoliticaReenvioNotificacion.Accion.ESPERAR)
                : pasoSagaRepository.persist(PasoSaga.crearNota(id, CodigoError.NOTIFICACION_SIN_RESPUESTA.codigo(), motivo))
                    .replaceWith(PoliticaReenvioNotificacion.Accion.DAR_POR_SIN_RESPUESTA));
    }

    /**
     * Vuelve a publicar el comando enviado más recientemente (estado SENT)
     * para esta saga, usando exactamente el mismo contenido — y por lo
     * tanto el mismo {@code eventId} incrustado — que se emitió la primera
     * vez. Es la idempotencia del servicio destino la que después decide si
     * esto es un reintento genuino o si no hace falta nada.
     */
    @WithTransaction
    public Uni<Void> reintentarUltimoComando(UUID comprobanteId) {
        return pasoSagaRepository.findLastSent(comprobanteId)
            .onItem().transformToUni(lastSent -> {
                if (lastSent == null) {
                    return Uni.createFrom().voidItem();
                }
                return salientes.registrar(new EventoSaliente(comprobanteId, lastSent.getStepName(),
                        lastSent.getTopic(), lastSent.getPayload()))
                    .replaceWithVoid();
            });
    }

    /**
     * Ids de las sagas que esperan respuesta de otro servicio y a las que {@link PoliticaReintentoSaga} manda
     * reintentar o expirar. Solo lectura; cada saga se procesa después en su PROPIA transacción
     * ({@link #recuperarSaga}) para que una saga que falla no arrastre a las demás ni deje a todas sin avanzar.
     */
    @WithSession
    public Uni<List<UUID>> listarIdsParaRecuperar(PoliticaReintentoSaga.Plazos plazos, int lote) {
        Instant ahora = Instant.now();
        return instanciaSagaRepository.findByEstados(EstadoSaga.listarReintentables(), lote)
            .map(sagas -> sagas.stream()
                .filter(saga -> !PoliticaReintentoSaga.Accion.ESPERAR.equals(PoliticaReintentoSaga.decidir(saga, ahora, plazos)))
                .map(InstanciaSaga::getId)
                .collect(Collectors.toList()));
    }

    /**
     * Reintenta (vuelve a publicar el último comando, que el destino trata de forma idempotente) o expira UNA saga.
     * Vuelve a leerla y a decidir dentro de su transacción: si otro evento la movió mientras tanto, no hace nada. La
     * transición es compare-and-set, así que dos instancias del watchdog no duplican reintentos.
     *
     * @return true si hizo algo
     */
    @WithTransaction
    public Uni<Boolean> recuperarSaga(UUID comprobanteId, PoliticaReintentoSaga.Plazos plazos) {
        return instanciaSagaRepository.findById(comprobanteId).onItem().transformToUni(saga -> {
            if (saga == null) {
                return Uni.createFrom().item(false);
            }
            PoliticaReintentoSaga.Accion accion = PoliticaReintentoSaga.decidir(saga, Instant.now(), plazos);
            return PoliticaReintentoSaga.Accion.ESPERAR.equals(accion)
                ? Uni.createFrom().item(false)
                : aplicar(accion, saga, plazos);
        });
    }

    /**
     * Cuenta como intento un reintento que FALLÓ (en su propia transacción, porque la del reintento se deshizo): sin
     * esto, una saga cuyo reintento siempre falla se reintentaría eternamente sin llegar nunca a EXPIRADA.
     */
    @WithTransaction
    public Uni<Void> contarReintentoFallido(UUID comprobanteId, PoliticaReintentoSaga.Plazos plazos, String causa) {
        return instanciaSagaRepository.findById(comprobanteId).onItem().transformToUni(saga -> {
            if (saga == null || !saga.getState().esReintentable()) {
                return Uni.createFrom().voidItem();
            }
            return instanciaSagaRepository.registrarReintento(comprobanteId, saga.getState(), saga.getReintentos())
                .onItem().transformToUni(actualizada -> actualizada == null
                    ? Uni.createFrom().voidItem()
                    : pasoSagaRepository.persist(PasoSaga.crearNota(comprobanteId, CodigoError.SAGA_REINTENTO_FALLIDO.codigo(),
                        Mensajes.obtenerTexto(CodigoError.SAGA_REINTENTO_FALLIDO, saga.getReintentos() + 1, plazos.maxReintentos(),
                            causa))).replaceWithVoid());
        });
    }

    private Uni<Boolean> aplicar(PoliticaReintentoSaga.Accion accion, InstanciaSaga saga, PoliticaReintentoSaga.Plazos plazos) {
        UUID id = saga.getId();
        if (PoliticaReintentoSaga.Accion.REINTENTAR.equals(accion)) {
            return instanciaSagaRepository.registrarReintento(id, saga.getState(), saga.getReintentos())
                .onItem().transformToUni(actualizada -> {
                    if (actualizada == null) {
                        return Uni.createFrom().item(false);
                    }
                    // No se usa actualizada.getReintentos(): tras el UPDATE masivo, findById devuelve la instancia ya
                    // cargada en esta sesión (caché de primer nivel) con el contador viejo.
                    String nota = Mensajes.obtenerTexto(CodigoError.SAGA_REINTENTO_AUTOMATICO, saga.getReintentos() + 1,
                        plazos.maxReintentos(), saga.getState());
                    return pasoSagaRepository.persist(PasoSaga.crearNota(id, CodigoError.SAGA_REINTENTO_AUTOMATICO.codigo(), nota))
                        .chain(() -> reintentarUltimoComando(id)).replaceWith(true);
                });
        }
        String motivo = Mensajes.obtenerTexto(CodigoError.SAGA_EXPIRADA, saga.getState(), plazos.maxReintentos());
        return instanciaSagaRepository.transicionarEstado(id, EstadoSaga.EXPIRADA, motivo, saga.getState())
            .onItem().transformToUni(actualizada -> {
                if (actualizada == null) {
                    return Uni.createFrom().item(false);
                }
                LogCodificado.error(LOG, CodigoError.SAGA_EXPIRADA, "comprobanteId=" + id, saga.getState(),
                    plazos.maxReintentos());
                return pasoSagaRepository.persist(PasoSaga.crearNota(id, CodigoError.SAGA_EXPIRADA.codigo(), motivo))
                    .replaceWith(true);
            });
    }

    // --- Camino feliz -----------------------------------------------------

    private Uni<ResultadoEvento> procesarComprobanteFirmado(ComprobanteFirmadoEventMessage event) {
        return instanciaSagaRepository.transicionarEstado(event.comprobanteId(), EstadoSaga.FIRMADO, null, EstadoSaga.CREADO,
                EstadoSaga.STOCK_RESERVADO, EstadoSaga.EXPIRADA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                ActualizarComprobanteCommand marcarFirmado = new ActualizarComprobanteCommand(UUID.randomUUID(),
                    event.comprobanteId(), ConstantesMensajeria.COMANDO_MARCAR_FIRMADO, event.xmlFirmado(), null, null,
                    null, null, Instant.now());
                EnviarComprobanteCommand enviarSri = new EnviarComprobanteCommand(UUID.randomUUID(),
                    event.comprobanteId(), saga.getClaveAcceso(), saga.getEmpresaRuc(), saga.getAmbiente(),
                    event.xmlFirmado(), Instant.now());
                return emitir(event.comprobanteId(), ConstantesMensajeria.COMANDO_MARCAR_FIRMADO,
                        ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, marcarFirmado)
                    .chain(() -> emitir(event.comprobanteId(), "EnviarComprobante",
                        ConstantesMensajeria.SRI_COMMANDS_TOPIC, enviarSri))
                    .replaceWith(ResultadoEvento.APLICADO);
            });
    }

    private Uni<ResultadoEvento> procesarSriAutorizado(SriResultadoEventMessage event) {
        return instanciaSagaRepository.transicionarEstado(event.comprobanteId(), EstadoSaga.AUTORIZADO, null,
                EstadoSaga.FIRMADO, EstadoSaga.EXPIRADA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                ActualizarComprobanteCommand command = new ActualizarComprobanteCommand(UUID.randomUUID(),
                    event.comprobanteId(), ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO, null,
                    event.xmlAutorizado(), event.numeroAutorizacion(), event.fechaAutorizacion(), null,
                    Instant.now());
                // A partir de acá comprobantes-service genera el RIDE y publica
                // ComprobanteAutorizado por su cuenta — notificacion-service lo
                // consume directo, este orquestador no tiene que hacer nada más
                // para que el correo salga.
                return emitir(event.comprobanteId(), ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO,
                    ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, command)
                    .chain(() -> emitirComandoDeStock(saga, ConstantesMensajeria.COMANDO_STOCK_CONFIRMAR))
                    .chain(() -> emitirMovimientoPendiente(event.comprobanteId()))
                    // Sin correo del receptor no habrá notificación: la saga termina aquí en vez de esperar para siempre.
                    .chain(() -> saga.isNotificacionEsperada()
                        ? Uni.createFrom().voidItem()
                        : instanciaSagaRepository.transicionarEstado(event.comprobanteId(),
                            EstadoSaga.AUTORIZADO_SIN_NOTIFICACION, null, EstadoSaga.AUTORIZADO).replaceWithVoid())
                    .replaceWith(ResultadoEvento.APLICADO);
            });
    }

    private Uni<ResultadoEvento> procesarNotificacionEnviada(UUID comprobanteId) {
        return instanciaSagaRepository.transicionarEstadoLimpiandoMotivo(comprobanteId, EstadoSaga.NOTIFICADO,
                EstadoSaga.AUTORIZADO, EstadoSaga.NOTIFICACION_FALLIDA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                ActualizarComprobanteCommand command = new ActualizarComprobanteCommand(UUID.randomUUID(),
                    comprobanteId, ConstantesMensajeria.COMANDO_MARCAR_NOTIFICADO, null, null, null, null, null,
                    Instant.now());
                return emitir(comprobanteId, ConstantesMensajeria.COMANDO_MARCAR_NOTIFICADO,
                    ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, command)
                    .replaceWith(ResultadoEvento.APLICADO);
            });
    }

    // --- Terminales de error (sin compensación) ----------------------------

    private Uni<ResultadoEvento> procesarFirmaFallida(UUID comprobanteId, String motivoError) {
        return instanciaSagaRepository.transicionarEstado(comprobanteId, EstadoSaga.FIRMA_FALLIDA, motivoError,
                EstadoSaga.CREADO, EstadoSaga.STOCK_RESERVADO, EstadoSaga.EXPIRADA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                ActualizarComprobanteCommand command = new ActualizarComprobanteCommand(UUID.randomUUID(),
                    comprobanteId, ConstantesMensajeria.COMANDO_MARCAR_FIRMA_FALLIDA, null, null, null, null,
                    motivoError, Instant.now());
                return emitir(comprobanteId, ConstantesMensajeria.COMANDO_MARCAR_FIRMA_FALLIDA,
                    ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC, command)
                    .chain(() -> emitirComandoDeStock(saga, ConstantesMensajeria.COMANDO_STOCK_LIBERAR))
                    .replaceWith(ResultadoEvento.APLICADO);
            });
    }

    private Uni<ResultadoEvento> procesarSriRechazo(SriResultadoEventMessage event, EstadoSaga estadoDestino, String tipoComando) {
        return instanciaSagaRepository.transicionarEstado(event.comprobanteId(), estadoDestino, event.motivoRechazo(),
                EstadoSaga.FIRMADO, EstadoSaga.EXPIRADA)
            .onItem().transformToUni(saga -> {
                if (saga == null) {
                    return Uni.createFrom().item(ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO);
                }
                ActualizarComprobanteCommand command = new ActualizarComprobanteCommand(UUID.randomUUID(),
                    event.comprobanteId(), tipoComando, null, null, null, null, event.motivoRechazo(), Instant.now());
                return emitir(event.comprobanteId(), tipoComando, ConstantesMensajeria.COMPROBANTE_COMMANDS_TOPIC,
                    command)
                    .chain(() -> emitirComandoDeStock(saga, ConstantesMensajeria.COMANDO_STOCK_LIBERAR))
                    .replaceWith(ResultadoEvento.APLICADO);
            });
    }

    /**
     * Una notificación fallida no revierte nada: para este punto el
     * comprobante ya está autorizado por el SRI (legalmente válido pase lo
     * que pase con el correo), así que no se manda ningún comando a
     * comprobantes-service — solo queda registrado acá, en la saga, para
     * que un humano (o un futuro mecanismo de reintento) lo pueda ver.
     */
    private Uni<ResultadoEvento> procesarNotificacionFallida(UUID comprobanteId, String motivoError) {
        return instanciaSagaRepository.transicionarEstado(comprobanteId, EstadoSaga.NOTIFICACION_FALLIDA, motivoError,
                EstadoSaga.AUTORIZADO)
            .map(saga -> saga == null ? ResultadoEvento.IGNORADO_ESTADO_NO_ESPERADO : ResultadoEvento.APLICADO);
    }

    // --- Ayudantes compartidos ----------------------------------------------

    private Uni<ResultadoEvento> ejecutarSiNoProcesado(UUID eventId, Supplier<Uni<ResultadoEvento>> accion) {
        return mensajesProcesados.esMensajeProcesado(eventId)
            .onItem().transformToUni(procesado -> Boolean.TRUE.equals(procesado)
                ? Uni.createFrom().item(ResultadoEvento.DUPLICADO)
                : accion.get().call(() -> marcarProcesado(eventId)));
    }

    private Uni<Void> registrarRecibido(UUID sagaId, String stepName) {
        return pasoSagaRepository.persist(PasoSaga.crearRecibido(sagaId, stepName)).replaceWithVoid();
    }

    private Uni<Void> emitir(UUID sagaId, String stepName, String topic, Object message) {
        String json = SerializadorJson.serializarAJson(objectMapper, message);
        return salientes.registrar(new EventoSaliente(sagaId, stepName, topic, json))
            .chain(() -> pasoSagaRepository.persist(PasoSaga.crearEnviado(sagaId, stepName, topic, json)))
            .replaceWithVoid();
    }

    private Uni<Void> marcarProcesado(UUID eventId) {
        return mensajesProcesados.marcarProcesado(eventId);
    }

    private <T> T leerJson(String json, Class<T> tipo) {
        try {
            return objectMapper.readValue(json, tipo);
        } catch (JsonProcessingException excepcion) {
            throw new ErrorInternoException(excepcion, OrquestacionError.PAYLOAD_SAGA_NO_LEIBLE);
        }
    }
}
