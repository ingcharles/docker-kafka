package com.facturacion.inventario.application.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;
import jakarta.validation.Valid;

import io.quarkus.hibernate.reactive.panache.common.WithSession;
import io.quarkus.hibernate.reactive.panache.common.WithTransaction;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.commons.exception.NoEncontradoException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.commons.paging.Orden;
import com.facturacion.commons.paging.PaginadoResponse;
import com.facturacion.commons.paging.ResultadoPagina;
import com.facturacion.inventario.application.dto.MovimientoKardexResponse;
import com.facturacion.inventario.application.dto.RegistrarAjusteKardexRequest;
import com.facturacion.inventario.application.dto.RegistrarEntradaKardexRequest;
import com.facturacion.inventario.application.dto.RegistrarTraspasoRequest;
import com.facturacion.inventario.application.dto.TraspasoResponse;
import com.facturacion.inventario.application.mapper.MovimientoKardexResponseMapper;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.entity.MovimientoKardex;
import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;
import com.facturacion.inventario.domain.model.vo.FiltroKardex;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.domain.repository.MovimientoKardexRepository;
import com.facturacion.inventario.domain.service.KardexCalculador;
import com.facturacion.inventario.shared.error.CodigoError;
import com.facturacion.inventario.shared.exception.ItemNoEsProductoException;
import com.facturacion.inventario.shared.exception.StockInsuficienteException;

/**
 * Kardex de costeo por promedio ponderado (ver {@link KardexCalculador}), llevado por ítem y por bodega: cada bodega
 * tiene su propia cadena de saldos y su propio costo promedio. Invariantes que mantiene todo este servicio:
 * <ul>
 *   <li>en todo momento, {@code movimiento_kardex.cantidad_saldo} (el último movimiento de un ítem en una bodega) es
 *       igual a {@code existencia_bodega.cantidad_disponible + cantidad_reservada} de esa bodega;</li>
 *   <li>{@code item.cantidad_disponible} y {@code item.cantidad_reservada} son el total de todas las bodegas, y se
 *       actualizan en la misma transacción que la existencia de la bodega.</li>
 * </ul>
 * Una reserva de stock (ver {@code ReservaStockService}) mueve cantidad entre disponible y reservada sin escribir kardex,
 * porque nada salió físicamente todavía; el kardex solo se escribe cuando el movimiento es real: una entrada, un ajuste, un
 * traspaso o la confirmación de una venta.
 */
@ApplicationScoped
public class KardexService {

    private final ItemRepository itemRepository;
    private final ExistenciaBodegaRepository existenciaRepository;
    private final MovimientoKardexRepository kardexRepository;
    private final BodegaService bodegaService;
    private final MovimientoKardexResponseMapper mapper;

    @Inject
    public KardexService(ItemRepository itemRepository, ExistenciaBodegaRepository existenciaRepository,
            MovimientoKardexRepository kardexRepository, BodegaService bodegaService,
            MovimientoKardexResponseMapper mapper) {
        this.itemRepository = itemRepository;
        this.existenciaRepository = existenciaRepository;
        this.kardexRepository = kardexRepository;
        this.bodegaService = bodegaService;
        this.mapper = mapper;
    }

    @WithTransaction
    public Uni<MovimientoKardexResponse> registrarEntrada(UUID itemId, @Valid RegistrarEntradaKardexRequest request) {
        return cargarProducto(itemId)
            .chain(item -> bodegaService.resolver(item.getRuc(), request.getBodegaId()))
            .chain(bodega -> obtenerSaldoActual(itemId, bodega.getId()).chain(saldo -> {
                KardexCalculador.ResultadoMovimiento resultado = KardexCalculador.calcularEntrada(
                    saldo.cantidadSaldo(), saldo.costoPromedioSaldo(), request.getCantidad(), request.getCostoUnitario());
                return sumarDisponible(itemId, bodega.getId(), request.getCantidad())
                    .chain(ignorado -> persistirMovimiento(itemId, bodega.getId(), TipoMovimientoKardex.ENTRADA,
                        request.getCantidad(), request.getCostoUnitario(), resultado, request.getReferenciaDocumento(),
                        request.getMotivo()));
            }))
            .map(mapper::toResponse);
    }

    @WithTransaction
    public Uni<MovimientoKardexResponse> registrarAjuste(UUID itemId, @Valid RegistrarAjusteKardexRequest request) {
        return cargarProducto(itemId)
            .chain(item -> bodegaService.resolver(item.getRuc(), request.getBodegaId()))
            .chain(bodega -> request.isPositivo()
                ? ajustarPositivo(itemId, bodega.getId(), request)
                : ajustarNegativo(itemId, bodega.getId(), request))
            .map(mapper::toResponse);
    }

    /**
     * Mueve existencia de una bodega a otra de la misma empresa. El total del ítem no cambia: sale de la bodega de origen
     * a su costo promedio y entra a la de destino a ese mismo costo (que recalcula el promedio del destino).
     */
    @WithTransaction
    public Uni<TraspasoResponse> registrarTraspaso(UUID itemId, @Valid RegistrarTraspasoRequest request) {
        if (request.getBodegaOrigenId().equals(request.getBodegaDestinoId())) {
            return Uni.createFrom().failure(new ErrorNegocioException(CodigoError.TRASPASO_MISMA_BODEGA));
        }
        return cargarProducto(itemId)
            .chain(item -> bodegaService.resolver(item.getRuc(), request.getBodegaOrigenId())
                .chain(origen -> bodegaService.resolver(item.getRuc(), request.getBodegaDestinoId())
                    .map(destino -> new Bodegas(origen.getId(), destino.getId()))))
            .chain(bodegas -> existenciaRepository.decrementarDisponible(itemId, bodegas.origen(), request.getCantidad())
                .chain(filas -> filas == 0
                    ? Uni.createFrom().<TraspasoResponse>failure(new StockInsuficienteException(itemId))
                    : escribirTraspaso(itemId, bodegas, request)));
    }

    /**
     * Usado por {@code ReservaStockService} al confirmar una venta: el stock ya salió de la existencia disponible en el
     * momento de la reserva, así que aquí solo se escribe el rastro contable (no se vuelve a tocar la existencia).
     */
    public Uni<MovimientoKardex> registrarSalidaConfirmada(UUID itemId, UUID bodegaId, BigDecimal cantidad,
            String referenciaDocumento) {
        return obtenerSaldoActual(itemId, bodegaId).chain(saldo -> {
            KardexCalculador.ResultadoMovimiento resultado = KardexCalculador.calcularSalida(
                saldo.cantidadSaldo(), saldo.costoPromedioSaldo(), cantidad);
            MovimientoKardex movimiento = new MovimientoKardex(UuidV7.generar(), itemId, bodegaId,
                TipoMovimientoKardex.SALIDA, cantidad, resultado.costoUnitarioAplicado(), resultado.cantidadSaldo(),
                resultado.costoPromedioSaldo(), resultado.valorSaldo(), referenciaDocumento,
                "Confirmación de venta", Instant.now());
            return kardexRepository.persist(movimiento);
        });
    }

    /** Costo unitario con el que salió la venta de esa referencia; { null} si no quedó su salida. */
    public Uni<BigDecimal> obtenerCostoDeSalida(UUID itemId, UUID bodegaId, String referencia) {
        return kardexRepository.findSalida(itemId, bodegaId, referencia)
            .map(salida -> salida == null ? null : salida.getCostoUnitario());
    }

    /** Entrada causada por un comprobante; sin costo indicado entra al costo promedio vigente. */
    public Uni<MovimientoKardex> registrarIngresoDeComprobante(UUID itemId, UUID bodegaId, BigDecimal cantidad,
            BigDecimal costoUnitario, TipoMovimientoKardex tipo, String referencia, String motivo) {
        return obtenerSaldoActual(itemId, bodegaId).chain(saldo -> {
            BigDecimal costo = costoUnitario == null ? saldo.costoPromedioSaldo() : costoUnitario;
            KardexCalculador.ResultadoMovimiento resultado = KardexCalculador.calcularEntrada(
                saldo.cantidadSaldo(), saldo.costoPromedioSaldo(), cantidad, costo);
            return sumarDisponible(itemId, bodegaId, cantidad)
                .chain(ignorado -> persistirMovimiento(itemId, bodegaId, tipo, cantidad, costo, resultado, referencia, motivo));
        });
    }

    /** { false}, sin escribir nada, si la bodega ya no tiene esa cantidad. */
    public Uni<Boolean> registrarReversoDeIngreso(UUID itemId, UUID bodegaId, BigDecimal cantidad, String referencia,
            String motivo) {
        return restarDisponible(itemId, bodegaId, cantidad).chain(restado -> {
            if (!restado) {
                return Uni.createFrom().item(false);
            }
            return obtenerSaldoActual(itemId, bodegaId).chain(saldo -> {
                KardexCalculador.ResultadoMovimiento resultado = KardexCalculador.calcularSalida(
                    saldo.cantidadSaldo(), saldo.costoPromedioSaldo(), cantidad);
                return persistirMovimiento(itemId, bodegaId, TipoMovimientoKardex.ANULACION_ENTRADA, cantidad,
                    saldo.costoPromedioSaldo(), resultado, referencia, motivo).replaceWith(true);
            });
        });
    }

    @WithSession
    public Uni<PaginadoResponse<MovimientoKardexResponse>> listarMovimientos(FiltroKardex filtro, int page, int limit,
            List<Orden> orden) {
        return kardexRepository.findPagedByItemId(filtro, page, limit, orden)
            .map((ResultadoPagina<MovimientoKardex> resultadoPagina) -> {
                List<MovimientoKardexResponse> items = resultadoPagina.items().stream()
                    .map(mapper::toResponse)
                    .collect(Collectors.toList());
                return PaginadoResponse.of(items, page, limit, resultadoPagina.total());
            });
    }

    private Uni<MovimientoKardex> ajustarPositivo(UUID itemId, UUID bodegaId, RegistrarAjusteKardexRequest request) {
        return obtenerSaldoActual(itemId, bodegaId).chain(saldo -> {
            KardexCalculador.ResultadoMovimiento resultado = KardexCalculador.calcularEntrada(
                saldo.cantidadSaldo(), saldo.costoPromedioSaldo(), request.getCantidad(), saldo.costoPromedioSaldo());
            return sumarDisponible(itemId, bodegaId, request.getCantidad())
                .chain(ignorado -> persistirMovimiento(itemId, bodegaId, TipoMovimientoKardex.AJUSTE_POSITIVO,
                    request.getCantidad(), saldo.costoPromedioSaldo(), resultado, null, request.getMotivo()));
        });
    }

    private Uni<MovimientoKardex> ajustarNegativo(UUID itemId, UUID bodegaId, RegistrarAjusteKardexRequest request) {
        return restarDisponible(itemId, bodegaId, request.getCantidad()).chain(restado -> {
            if (!restado) {
                return Uni.createFrom().<MovimientoKardex>failure(new StockInsuficienteException(itemId));
            }
            return obtenerSaldoActual(itemId, bodegaId).chain(saldo -> {
                KardexCalculador.ResultadoMovimiento resultado = KardexCalculador.calcularSalida(
                    saldo.cantidadSaldo(), saldo.costoPromedioSaldo(), request.getCantidad());
                return persistirMovimiento(itemId, bodegaId, TipoMovimientoKardex.AJUSTE_NEGATIVO, request.getCantidad(),
                    saldo.costoPromedioSaldo(), resultado, null, request.getMotivo());
            });
        });
    }

    private Uni<TraspasoResponse> escribirTraspaso(UUID itemId, Bodegas bodegas, RegistrarTraspasoRequest request) {
        return obtenerSaldoActual(itemId, bodegas.origen()).chain(saldoOrigen -> {
            KardexCalculador.ResultadoMovimiento salida = KardexCalculador.calcularSalida(
                saldoOrigen.cantidadSaldo(), saldoOrigen.costoPromedioSaldo(), request.getCantidad());
            return persistirMovimiento(itemId, bodegas.origen(), TipoMovimientoKardex.TRASPASO_SALIDA,
                request.getCantidad(), saldoOrigen.costoPromedioSaldo(), salida, null, request.getMotivo())
                .chain(movimientoSalida -> obtenerSaldoActual(itemId, bodegas.destino()).chain(saldoDestino -> {
                    KardexCalculador.ResultadoMovimiento entrada = KardexCalculador.calcularEntrada(
                        saldoDestino.cantidadSaldo(), saldoDestino.costoPromedioSaldo(), request.getCantidad(),
                        saldoOrigen.costoPromedioSaldo());
                    // El traspaso no cambia el total del ítem: se suma cero solo para turnarse con otras entradas del mismo ítem.
                    return itemRepository.incrementarDisponible(itemId, BigDecimal.ZERO)
                        .chain(bloqueado -> existenciaRepository.incrementarDisponible(itemId, bodegas.destino(), request.getCantidad()))
                        .chain(ignorado -> persistirMovimiento(itemId, bodegas.destino(),
                            TipoMovimientoKardex.TRASPASO_ENTRADA, request.getCantidad(), saldoOrigen.costoPromedioSaldo(),
                            entrada, null, request.getMotivo()))
                        .map(movimientoEntrada -> new TraspasoResponse(mapper.toResponse(movimientoSalida),
                            mapper.toResponse(movimientoEntrada)));
                }));
        });
    }

    /**
     * Suma a la existencia de la bodega y al total del ítem. Primero se toma la fila del ítem (el UPDATE la bloquea hasta
     * el commit): dos entradas simultáneas del mismo ítem se turnan, y la segunda ya encuentra la existencia creada por la primera.
     */
    private Uni<Integer> sumarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return itemRepository.incrementarDisponible(itemId, cantidad)
            .chain(ignorado -> existenciaRepository.incrementarDisponible(itemId, bodegaId, cantidad));
    }

    /** Resta de la existencia de la bodega y del total del ítem; {@code false} si la bodega no tiene suficiente. */
    private Uni<Boolean> restarDisponible(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
        return existenciaRepository.decrementarDisponible(itemId, bodegaId, cantidad).chain(filas -> filas == 0
            ? Uni.createFrom().item(false)
            : itemRepository.decrementarDisponible(itemId, cantidad).replaceWith(true));
    }

    private Uni<Item> cargarProducto(UUID itemId) {
        return itemRepository.findById(itemId)
            .onItem().ifNull().failWith(() -> new NoEncontradoException(CodigoError.ITEM_NO_ENCONTRADO, itemId))
            .onItem().transform(item -> {
                if (!item.esProducto()) {
                    throw new ItemNoEsProductoException(itemId);
                }
                return item;
            });
    }

    private Uni<KardexCalculador.ResultadoMovimiento> obtenerSaldoActual(UUID itemId, UUID bodegaId) {
        return kardexRepository.findUltimoByItemIdYBodegaId(itemId, bodegaId)
            .map(ultimo -> ultimo == null
                ? new KardexCalculador.ResultadoMovimiento(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO,
                    BigDecimal.ZERO)
                : new KardexCalculador.ResultadoMovimiento(ultimo.getCantidadSaldo(), ultimo.getCostoPromedioSaldo(),
                    ultimo.getValorSaldo(), BigDecimal.ZERO));
    }

    private Uni<MovimientoKardex> persistirMovimiento(UUID itemId, UUID bodegaId, TipoMovimientoKardex tipo,
            BigDecimal cantidad, BigDecimal costoUnitario, KardexCalculador.ResultadoMovimiento resultado,
            String referenciaDocumento, String motivo) {
        MovimientoKardex movimiento = new MovimientoKardex(UuidV7.generar(), itemId, bodegaId, tipo, cantidad,
            costoUnitario, resultado.cantidadSaldo(), resultado.costoPromedioSaldo(), resultado.valorSaldo(),
            referenciaDocumento, motivo, Instant.now());
        return kardexRepository.persist(movimiento);
    }

    private record Bodegas(UUID origen, UUID destino) {
    }
}
