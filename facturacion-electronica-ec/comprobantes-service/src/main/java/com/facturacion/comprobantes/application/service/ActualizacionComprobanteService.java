package com.facturacion.comprobantes.application.service;

import java.util.Base64;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.jboss.logging.Logger;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.exception.ConflictoException;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.reactive.TrabajoBloqueante;
import com.facturacion.commons.time.FechasSri;
import com.facturacion.comprobantes.application.event.ActualizarComprobanteCommand;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.enums.EstadoComprobante;
import com.facturacion.comprobantes.domain.port.EventosSalientes;
import com.facturacion.comprobantes.domain.port.GeneradorRide;
import com.facturacion.comprobantes.domain.repository.CatalogoSriRepository;
import com.facturacion.comprobantes.domain.repository.ComprobanteRepository;
import com.facturacion.comprobantes.domain.repository.ConfiguracionEmpresaLocalRepository;
import com.facturacion.comprobantes.shared.constant.ConstantesMensajeria;
import com.facturacion.comprobantes.shared.error.CodigoError;
import com.facturacion.comprobantes.shared.error.CodigoLog;

/**
 * Aplica al comprobante las transiciones de estado que llegan del orquestador de la saga (ver
 * {@code ConstantesMensajeria.COMANDO_*}); es la otra mitad del ciclo de vida, separada de la emisión. Es aquí, en
 * {@code MARCAR_AUTORIZADO}, donde se genera y guarda el RIDE en PDF (nunca antes: debe mostrar el número y la
 * fecha de autorización reales).
 * <p>
 * Una transición que no sigue el orden del ciclo de vida (ver {@link EstadoComprobante#puedePasarA}) no se aplica:
 * un comando repetido o fuera de orden ya no puede retroceder un comprobante autorizado a "firmado", ni regenerar
 * el RIDE y reenviar el correo.
 */
@ApplicationScoped
public class ActualizacionComprobanteService {

    /** Color primario de la empresa (#RRGGBB): el del número del documento en el RIDE. */
    private static final String CLAVE_COLOR_PRIMARIO = "empresa.color1";
    /** Logo de la empresa en base64. */
    private static final String CLAVE_RIDE_LOGO = "ride.logo";

    private static final Logger LOG = Logger.getLogger(ActualizacionComprobanteService.class);

    private final ComprobanteRepository comprobanteRepository;
    private final ConfiguracionEmpresaLocalRepository configuracionEmpresaLocalRepository;
    private final CatalogoSriRepository catalogoSriRepository;
    private final GeneradorRide rideGenerador;
    private final EventosSalientes salientes;
    private final EventosComprobante eventos;
    private final EventosContables eventosContables;
    private final ControlDeCupo controlDeCupo;

    @Inject
    public ActualizacionComprobanteService(ComprobanteRepository comprobanteRepository,
            ConfiguracionEmpresaLocalRepository configuracionEmpresaLocalRepository,
            CatalogoSriRepository catalogoSriRepository, GeneradorRide rideGenerador,
            EventosSalientes salientes, EventosComprobante eventos, EventosContables eventosContables,
            ControlDeCupo controlDeCupo) {
        this.comprobanteRepository = comprobanteRepository;
        this.configuracionEmpresaLocalRepository = configuracionEmpresaLocalRepository;
        this.catalogoSriRepository = catalogoSriRepository;
        this.rideGenerador = rideGenerador;
        this.salientes = salientes;
        this.eventos = eventos;
        this.eventosContables = eventosContables;
        this.controlDeCupo = controlDeCupo;
    }

    /** Estado al que lleva cada comando; un comando desconocido es un error de programación del orquestador. */
    static EstadoComprobante obtenerEstadoDestino(String tipoComando) {
        return switch (tipoComando) {
            case ConstantesMensajeria.COMANDO_MARCAR_FIRMADO -> EstadoComprobante.FIRMADO;
            case ConstantesMensajeria.COMANDO_MARCAR_FIRMA_FALLIDA -> EstadoComprobante.FIRMA_FALLIDA;
            case ConstantesMensajeria.COMANDO_MARCAR_NO_AUTORIZADO -> EstadoComprobante.NO_AUTORIZADO;
            case ConstantesMensajeria.COMANDO_MARCAR_NOTIFICADO -> EstadoComprobante.NOTIFICADO;
            case ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO -> EstadoComprobante.AUTORIZADO;
            case ConstantesMensajeria.COMANDO_MARCAR_STOCK_INSUFICIENTE -> EstadoComprobante.STOCK_INSUFICIENTE;
            default -> throw new ErrorNegocioException(CodigoError.COMANDO_DESCONOCIDO, tipoComando);
        };
    }

    /**
     * Aplica el comando sin RIDE previo (la sesión y la transacción las abre quien llama). Para AUTORIZADO genera el
     * RIDE aquí mismo; el consumidor usa {@link #aplicarComando(ActualizarComprobanteCommand, byte[])} con el RIDE ya
     * generado fuera de la transacción.
     */
    public Uni<ResultadoComando> aplicarComando(ActualizarComprobanteCommand command) {
        return aplicarComando(command, null);
    }

    /**
     * Aplica el comando. {@code rideGenerado} es el PDF que {@link #generarRide} armó antes, sin transacción abierta;
     * si es {@code null} (el estado cambió entre la lectura y esta transacción) el RIDE se genera aquí.
     */
    public Uni<ResultadoComando> aplicarComando(ActualizarComprobanteCommand command, byte[] rideGenerado) {
        return comprobanteRepository.findById(command.comprobanteId())
            .onItem().ifNull().failWith(() ->
                new NoEncontradoException(CodigoError.COMPROBANTE_NO_ENCONTRADO, command.comprobanteId()))
            .onItem().transformToUni(comprobante -> {
                if (ConstantesMensajeria.COMANDO_REENVIAR_NOTIFICACION.equals(command.tipoComando())) {
                    return reenviarNotificacion(comprobante);
                }
                EstadoComprobante destino = obtenerEstadoDestino(command.tipoComando());
                if (comprobante.esSaltoDePasos(destino)) {
                    // No se descarta en silencio: el comprobante quedaría atascado aunque el SRI ya lo autorizó.
                    LogCodificado.error(LOG, CodigoLog.COMANDO_FUERA_DE_ORDEN, "comprobanteId=" + comprobante.getId(),
                        command.tipoComando(), command.eventId(), comprobante.getEstado(), destino);
                    return Uni.<ResultadoComando>createFrom().failure(new ConflictoException(CodigoError.COMANDO_FUERA_DE_ORDEN, command.tipoComando(),
                        comprobante.getId(), comprobante.getEstado(), destino));
                }
                if (!comprobante.esTransicionPermitidaA(destino)) {
                    LogCodificado.warn(LOG, CodigoLog.COMANDO_IGNORADO, "comprobanteId=" + comprobante.getId(), command.tipoComando(),
                        command.eventId(), comprobante.getEstado(), destino);
                    return Uni.createFrom().item(ResultadoComando.IGNORADO_TRANSICION_NO_PERMITIDA);
                }
                if (EstadoComprobante.AUTORIZADO.equals(destino)) {
                    return autorizar(comprobante, command, rideGenerado).replaceWith(ResultadoComando.APLICADO);
                }
                aplicarTransicion(comprobante, destino, command);
                Uni<Void> devolucion = destino.esRechazoDefinitivo() ? controlDeCupo.devolver(comprobante.getId())
                    : Uni.createFrom().voidItem();
                return comprobanteRepository.update(comprobante).chain(() -> devolucion)
                    .replaceWith(ResultadoComando.APLICADO);
            });
    }

    /** Pedido por el orquestador al reenviar en masa las notificaciones fallidas; no cambia el estado del comprobante. */
    private Uni<ResultadoComando> reenviarNotificacion(Comprobante comprobante) {
        try {
            ReenvioNotificacionService.exigirReenviable(comprobante);
        } catch (ConflictoException excepcion) {
            LogCodificado.warn(LOG, CodigoLog.REENVIO_NO_APLICA, "comprobanteId=" + comprobante.getId(), excepcion.getMessage());
            return Uni.createFrom().item(ResultadoComando.REENVIO_NO_APLICA);
        }
        return salientes.registrar(eventos.construirEventoAutorizado(comprobante))
            .replaceWith(ResultadoComando.REENVIO_PUBLICADO);
    }

    private static void aplicarTransicion(Comprobante comprobante, EstadoComprobante destino,
            ActualizarComprobanteCommand command) {
        switch (destino) {
            case FIRMADO -> comprobante.marcarFirmado(command.xmlFirmado());
            case FIRMA_FALLIDA -> comprobante.marcarFirmaFallida(command.motivoRechazo());
            case NO_AUTORIZADO -> comprobante.marcarNoAutorizado(command.motivoRechazo());
            case NOTIFICADO -> comprobante.marcarNotificado();
            case STOCK_INSUFICIENTE -> comprobante.marcarStockInsuficiente(command.motivoRechazo());
            default -> throw new IllegalArgumentException("Destino no aplicable por este camino: " + destino);
        }
    }

    /** Marca el comprobante como autorizado, le adjunta el RIDE (el ya generado o, si falta, uno nuevo) y publica el correo. */
    private Uni<Void> autorizar(Comprobante comprobante, ActualizarComprobanteCommand command, byte[] rideGenerado) {
        comprobante.marcarAutorizado(command.xmlAutorizado(), command.numeroAutorizacion(),
            command.fechaAutorizacion());
        Uni<byte[]> ride = rideGenerado != null
            ? Uni.createFrom().item(rideGenerado)
            : leerAjustesDelRide(comprobante).chain(this::generarRide);
        return ride.chain(pdf -> {
            comprobante.adjuntarRide(pdf);
            return comprobanteRepository.update(comprobante).chain(this::publicarContabilizable)
                .chain(this::publicarAutorizadoSiHayCorreo);
        });
    }

    /**
     * Paso 1 del RIDE, dentro de una sesión de solo lectura y sin transacción: lee del comprobante y de los ajustes de
     * la empresa lo que hace falta para el PDF. Devuelve {@code null} si el comando no es de autorización o si el
     * comprobante no puede autorizarse ahora (no existe, ya estaba autorizado o salta pasos): en ese caso la
     * transacción corta de {@link #aplicarComando(ActualizarComprobanteCommand, byte[])} decide qué hacer.
     */
    public Uni<DatosRide> leerDatosDelRide(ActualizarComprobanteCommand command) {
        if (!ConstantesMensajeria.COMANDO_MARCAR_AUTORIZADO.equals(command.tipoComando())) {
            return Uni.createFrom().<DatosRide>nullItem();
        }
        return comprobanteRepository.findById(command.comprobanteId())
            .onItem().transformToUni(comprobante -> {
                if (comprobante == null || comprobante.esSaltoDePasos(EstadoComprobante.AUTORIZADO)
                        || !comprobante.esTransicionPermitidaA(EstadoComprobante.AUTORIZADO)) {
                    return Uni.createFrom().<DatosRide>nullItem();
                }
                comprobante.marcarAutorizado(command.xmlAutorizado(), command.numeroAutorizacion(),
                    command.fechaAutorizacion());
                return leerAjustesDelRide(comprobante);
            });
    }

    /**
     * El RIDE se genera acá, no antes: recién ahora existen numeroAutorizacion/fechaAutorizacion reales para
     * mostrar. El colorRide es un ajuste opcional por empresa (configuracion_empresa en firma-electronica-service,
     * ver ConfiguracionEmpresaLocal); si no está, GeneradorRide usa su estilo por defecto.
     */
    private Uni<DatosRide> leerAjustesDelRide(Comprobante comprobante) {
        // Las lecturas van encadenadas, no en paralelo: dos consultas Hibernate Reactive concurrentes sobre la misma
        // sesión rompen el procesamiento del result set.
        return configuracionEmpresaLocalRepository.findByRucAndClave(comprobante.getEmpresaRuc(), CLAVE_COLOR_PRIMARIO)
            .onItem().transformToUni(configuracionColor -> configuracionEmpresaLocalRepository
                .findByRucAndClave(comprobante.getEmpresaRuc(), CLAVE_RIDE_LOGO)
                .onItem().transformToUni(configuracionLogo -> catalogoSriRepository
                    .cargar(FechasSri.convertirAFecha(comprobante.getFechaEmision()))
                    .onItem().transform(catalogos -> new DatosRide(comprobante,
                        configuracionColor == null ? null : configuracionColor.getValor(),
                        decodificarLogo(configuracionLogo == null ? null : configuracionLogo.getValor()), catalogos))));
    }

    /**
     * Paso 2 del RIDE, sin sesión ni transacción: arma el PDF. Es CPU (PDFBox, código de barras), por eso va fuera del
     * event loop, y no retiene ninguna conexión mientras tarda. Las descripciones de las formas de pago salen del
     * catálogo (tabla forma_pago). Devuelve {@code null} si no hay datos (el comando no pedía RIDE).
     */
    public Uni<byte[]> generarRide(DatosRide datos) {
        if (datos == null) {
            return Uni.createFrom().<byte[]>nullItem();
        }
        return TrabajoBloqueante.ejecutar(() -> rideGenerador.generar(datos.comprobante(), datos.colorRide(),
            datos.logo(), datos.catalogos()));
    }

    /** El logo viaja en base64 (ajuste "ride.logo"); si no está o no se puede decodificar, el RIDE sale sin logo. */
    private static byte[] decodificarLogo(String base64) {
        if (base64 == null || base64.isBlank()) {
            return null;
        }
        try {
            return Base64.getDecoder().decode(base64);
        } catch (IllegalArgumentException excepcion) {
            LogCodificado.warn(LOG, CodigoLog.LOGO_NO_VALIDO, null);
            return null;
        }
    }

    /**
     * Deja el evento fiscal para contabilidad en la misma transacción que la autorización, con o sin correo del receptor.
     * La guía de remisión no tiene efecto contable y no lo publica.
     */
    private Uni<Comprobante> publicarContabilizable(Comprobante comprobante) {
        if (!EventosContables.esContable(comprobante)) {
            return Uni.createFrom().item(comprobante);
        }
        return salientes.registrar(eventosContables.construirEventoContabilizable(comprobante)).replaceWith(comprobante);
    }

    /** Si el llamador nunca dio un correo no hay nada que notificar: no es un error, simplemente no se publica. */
    private Uni<Void> publicarAutorizadoSiHayCorreo(Comprobante comprobante) {
        if (!EventosComprobante.tieneCorreo(comprobante)) {
            return Uni.createFrom().voidItem();
        }
        return salientes.registrar(eventos.construirEventoAutorizado(comprobante)).replaceWithVoid();
    }
}
