package com.facturacion.inventario.application.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.inventario.application.event.ItemCantidadPayload;
import com.facturacion.inventario.domain.model.entity.ReservaStock;
import com.facturacion.inventario.domain.model.enums.EstadoReserva;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.domain.repository.ReservaStockRepository;

/**
 * Reserva/confirma/libera stock para los comandos que llegan desde
 * {@code facturacion-orchestrator-service} (ver
 * {@code infrastructure.messaging.consumer.StockCommandConsumer}). Una
 * reserva descuenta {@code cantidadDisponible} de inmediato, pero <b>no</b>
 * escribe kardex — el kardex (el rastro contable real) solo se escribe al
 * confirmar, cuando el SRI ya autorizó el comprobante. Patrón "reservar → confirmar/liberar" con
 * compensación dentro del mismo intento, que además deja ese rastro contable al confirmar.
 * <p>
 * Ninguno de los tres métodos públicos lleva su propia anotación
 * {@code @WithTransaction} a propósito: siempre se invocan desde
 * {@code StockCommandConsumer}, que administra una única transacción por
 * comando — reutiliza esa sesión en vez de anidar una nueva (mismo motivo
 * que {@code FirmaXadesService} en firma-electronica-service).
 */
@ApplicationScoped
public class ReservaStockService {

    private static final String PREFIJO_REFERENCIA = "comprobante:";
    private static final String SEPARADOR_REFERENCIA = " · ";

    private final ItemRepository itemRepository;
    private final ExistenciaBodegaRepository existenciaRepository;
    private final ReservaStockRepository reservaRepository;
    private final BodegaService bodegaService;
    private final KardexService kardexService;

    @Inject
    public ReservaStockService(ItemRepository itemRepository, ExistenciaBodegaRepository existenciaRepository,
            ReservaStockRepository reservaRepository, BodegaService bodegaService, KardexService kardexService) {
        this.itemRepository = itemRepository;
        this.existenciaRepository = existenciaRepository;
        this.reservaRepository = reservaRepository;
        this.bodegaService = bodegaService;
        this.kardexService = kardexService;
    }

    /**
     * Reserva el stock de los PRODUCTO de la lista; los SERVICIO no tienen stock y se ignoran (si no, facturar un
     * servicio daría "stock insuficiente"). Un ítem que no existe sí cuenta como insuficiente.
     */
    public Uni<ResultadoReserva> reservarTodos(UUID comprobanteId, String empresaRuc, List<ItemCantidadPayload> items) {
        return revisarItems(empresaRuc, items).onItem().transformToUni(revisados -> {
            List<UUID> ajenos = revisados.stream().filter(revisado -> !revisado.esDeLaEmpresa())
                .map(revisado -> revisado.item().itemId()).toList();
            if (!ajenos.isEmpty()) {
                return Uni.createFrom().item(new ResultadoReserva(false, ajenos));
            }
            List<ItemCantidadPayload> productos = revisados.stream().filter(revisado -> !revisado.esServicio())
                .map(Revisado::item).toList();
            return productos.isEmpty()
                ? Uni.createFrom().item(new ResultadoReserva(true, List.of()))
                : resolverBodegas(empresaRuc, productos).chain(lineas -> reservarProductos(comprobanteId, lineas));
        });
    }

    /** Cada ítem con dos datos: si es de la empresa del comprobante (existe y su RUC coincide) y si es un servicio. */
    private Uni<List<Revisado>> revisarItems(String empresaRuc, List<ItemCantidadPayload> items) {
        // Una sola consulta para todos los ítems del comprobante (no una por línea).
        return itemRepository.findAllById(items.stream().map(ItemCantidadPayload::itemId).collect(Collectors.toSet()))
            .map(encontrados -> items.stream().map(item -> {
                Item encontrado = encontrados.get(item.itemId());
                return new Revisado(item, encontrado != null && empresaRuc != null && empresaRuc.equals(encontrado.getRuc()),
                    encontrado != null && !TipoItem.PRODUCTO.equals(encontrado.getTipo()));
            }).toList());
    }

    /**
     * Cada producto con la bodega de la que sale: la indicada o la principal de la empresa. Una bodega que no existe, es
     * de otra empresa o está inactiva deja esa línea sin bodega ({@code null}) y cuenta como stock insuficiente.
     */
    private Uni<List<Linea>> resolverBodegas(String empresaRuc, List<ItemCantidadPayload> productos) {
        // Cada bodega distinta se resuelve una sola vez (no una por producto).
        // Optional: Multi no admite nulos y "sin bodega indicada" (null) es la bodega principal.
        Map<Optional<UUID>, UUID> resueltas = new HashMap<>();
        return Multi.createFrom().iterable(new LinkedHashSet<>(productos.stream()
                .map(item -> Optional.ofNullable(item.bodegaId())).toList()))
            .onItem().transformToUniAndConcatenate(pedida -> bodegaService.resolver(empresaRuc, pedida.orElse(null))
                .map(bodega -> Optional.of(bodega.getId()))
                .onFailure().recoverWithItem(Optional.<UUID>empty())
                .invoke(real -> resueltas.put(pedida, real.orElse(null))))
            .collect().asList()
            .map(ignorado -> productos.stream()
                .map(item -> new Linea(item.itemId(), resueltas.get(Optional.ofNullable(item.bodegaId())), item.cantidad())).toList());
    }

    private Uni<ResultadoReserva> reservarProductos(UUID comprobanteId, List<Linea> lineas) {
        List<Linea> reservadas = Collections.synchronizedList(new ArrayList<>());
        List<UUID> insuficientes = Collections.synchronizedList(new ArrayList<>());

        return Multi.createFrom().iterable(lineas)
            .onItem().transformToUniAndConcatenate(linea -> intentarReservar(linea)
                .onItem().invoke(reservo -> {
                    if (reservo) {
                        reservadas.add(linea);
                    } else {
                        insuficientes.add(linea.itemId());
                    }
                }))
            .collect().last()
            .onItem().transformToUni(ignorado -> {
                if (!insuficientes.isEmpty()) {
                    return compensarReservasParciales(reservadas)
                        .replaceWith(new ResultadoReserva(false, insuficientes));
                }
                return persistirReservas(comprobanteId, lineas).replaceWith(new ResultadoReserva(true, List.of()));
            });
    }

    /** Reserva en la bodega y, si alcanzó, en el total del ítem (la bodega nunca tiene más que el total). */
    private Uni<Boolean> intentarReservar(Linea linea) {
        if (linea.bodegaId() == null) {
            return Uni.createFrom().item(false);
        }
        return existenciaRepository.intentarReservar(linea.itemId(), linea.bodegaId(), linea.cantidad())
            .chain(filas -> filas != null && filas > 0
                ? itemRepository.intentarReservar(linea.itemId(), linea.cantidad()).map(total -> total != null && total > 0)
                : Uni.createFrom().item(false));
    }

    public Uni<Void> confirmarTodos(UUID comprobanteId, String numeroDocumento) {
        return reservaRepository.findByComprobanteIdAndEstado(comprobanteId, EstadoReserva.RESERVADO)
            .onItem().transformToMulti(reservas -> Multi.createFrom().iterable(reservas))
            .onItem().transformToUniAndConcatenate(reserva -> existenciaRepository
                .confirmarReserva(reserva.getItemId(), reserva.getBodegaId(), reserva.getCantidad())
                .chain(ignorado -> itemRepository.confirmarReserva(reserva.getItemId(), reserva.getCantidad()))
                .chain(ignorado -> kardexService.registrarSalidaConfirmada(reserva.getItemId(), reserva.getBodegaId(),
                    reserva.getCantidad(), armarReferencia(comprobanteId, numeroDocumento)))
                .chain(ignorado -> reservaRepository.actualizarEstado(reserva.getId(), EstadoReserva.CONFIRMADO,
                    EstadoReserva.RESERVADO)))
            .collect().last()
            .replaceWithVoid();
    }

    /** Lo que queda en el kárdex: el número del comprobante (si se conoce) y su id, p. ej. {@code 001-001-000000128 · comprobante:<id>}. */
    static String armarReferencia(UUID comprobanteId, String numeroDocumento) {
        String id = PREFIJO_REFERENCIA + comprobanteId;
        return numeroDocumento == null || numeroDocumento.isBlank() ? id : numeroDocumento + SEPARADOR_REFERENCIA + id;
    }

    public Uni<Void> liberarTodos(UUID comprobanteId) {
        return reservaRepository.findByComprobanteIdAndEstado(comprobanteId, EstadoReserva.RESERVADO)
            .onItem().transformToMulti(reservas -> Multi.createFrom().iterable(reservas))
            .onItem().transformToUniAndConcatenate(reserva -> liberar(reserva.getItemId(), reserva.getBodegaId(),
                reserva.getCantidad())
                .chain(ignorado -> reservaRepository.actualizarEstado(reserva.getId(), EstadoReserva.LIBERADO,
                    EstadoReserva.RESERVADO)))
            .collect().last()
            .replaceWithVoid();
    }

    private Uni<Void> compensarReservasParciales(List<Linea> reservadas) {
        return Multi.createFrom().iterable(List.copyOf(reservadas))
            .onItem().transformToUniAndConcatenate(linea -> liberar(linea.itemId(), linea.bodegaId(), linea.cantidad()))
            .collect().last()
            .replaceWithVoid();
    }

    private Uni<Integer> liberar(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return existenciaRepository.liberarReserva(itemId, bodegaId, cantidad)
            .chain(ignorado -> itemRepository.liberarReserva(itemId, cantidad));
    }

    private Uni<Void> persistirReservas(UUID comprobanteId, List<Linea> lineas) {
        return Multi.createFrom().iterable(lineas)
            .onItem().transformToUniAndConcatenate(linea -> reservaRepository.persist(new ReservaStock(
                UuidV7.generar(), comprobanteId, linea.itemId(), linea.bodegaId(), linea.cantidad(),
                EstadoReserva.RESERVADO, Instant.now())))
            .collect().last()
            .replaceWithVoid();
    }

    /** Un producto, la bodega de la que sale ({@code null} si no se pudo resolver) y la cantidad pedida. */
    private record Linea(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
    }

    private record Revisado(ItemCantidadPayload item, boolean esDeLaEmpresa, boolean esServicio) {
    }

    public record ResultadoReserva(boolean exitoso, List<UUID> itemsInsuficientes) {
    }
}
