package com.facturacion.inventario.application.service;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import jakarta.enterprise.context.ApplicationScoped;
import jakarta.inject.Inject;

import org.jboss.logging.Logger;

import io.smallrye.mutiny.Multi;
import io.smallrye.mutiny.Uni;

import com.facturacion.commons.error.LogCodificado;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.inventario.application.event.ItemCantidadPayload;
import com.facturacion.inventario.domain.model.entity.IngresoStock;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.entity.ReservaStock;
import com.facturacion.inventario.domain.model.enums.EstadoIngresoStock;
import com.facturacion.inventario.domain.model.enums.EstadoReserva;
import com.facturacion.inventario.domain.model.enums.TipoIngresoStock;
import com.facturacion.inventario.domain.repository.IngresoStockRepository;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.domain.repository.ReservaStockRepository;
import com.facturacion.inventario.domain.service.RepartoDevolucion;
import com.facturacion.inventario.shared.error.CodigoLog;

/**
 * La mercadería que entra por comprobantes: lo que devuelve una nota de crédito, lo que compra una liquidación y lo que
 * hay que deshacer cuando un comprobante se anula. Los comandos llegan una sola vez (inbox del consumidor).
 */
@ApplicationScoped
public class IngresoStockService {

    private static final Logger LOG = Logger.getLogger(IngresoStockService.class);
    private static final String MOTIVO_DEVOLUCION = "Devolución por nota de crédito";
    private static final String MOTIVO_VENTA_ANULADA = "Factura anulada";
    private static final String MOTIVO_COMPRA = "Liquidación de compra";
    private static final String MOTIVO_INGRESO_ANULADO = "Comprobante anulado";

    private final ItemRepository itemRepository;
    private final ReservaStockRepository reservaRepository;
    private final IngresoStockRepository ingresoRepository;
    private final BodegaService bodegaService;
    private final KardexService kardexService;

    @Inject
    public IngresoStockService(ItemRepository itemRepository, ReservaStockRepository reservaRepository,
            IngresoStockRepository ingresoRepository, BodegaService bodegaService, KardexService kardexService) {
        this.itemRepository = itemRepository;
        this.reservaRepository = reservaRepository;
        this.ingresoRepository = ingresoRepository;
        this.bodegaService = bodegaService;
        this.kardexService = kardexService;
    }

    /** Nota de crédito autorizada: la mercadería vuelve a las bodegas de las que salió con la factura. */
    public Uni<Void> devolver(UUID comprobanteId, UUID facturaId, List<ItemCantidadPayload> items, String numero) {
        Map<UUID, BigDecimal> pedido = items.stream().collect(Collectors.toMap(ItemCantidadPayload::itemId,
            ItemCantidadPayload::cantidad, BigDecimal::add));
        return reservaRepository.findByComprobanteIdAndEstado(facturaId, EstadoReserva.CONFIRMADO)
            .chain(vendido -> devolverDeLaFactura(comprobanteId, facturaId, vendido, pedido, numero, MOTIVO_DEVOLUCION));
    }

    /** Liquidación de compra autorizada: los productos entran a la bodega principal con su costo de compra. */
    public Uni<Void> ingresarCompra(UUID comprobanteId, String empresaRuc, List<ItemCantidadPayload> items, String numero) {
        return itemRepository.findAllById(items.stream().map(ItemCantidadPayload::itemId).collect(Collectors.toSet()))
            .chain(encontrados -> {
                List<ItemCantidadPayload> productos = items.stream()
                    .filter(item -> esProductoDeLaEmpresa(encontrados.get(item.itemId()), empresaRuc)).toList();
                if (productos.isEmpty()) {
                    return Uni.createFrom().voidItem();
                }
                return bodegaService.resolver(empresaRuc, null)
                    .chain(bodega -> Multi.createFrom().iterable(productos)
                        .onItem().transformToUniAndConcatenate(item -> ingresar(comprobanteId, null, item.itemId(),
                            bodega.getId(), item.cantidad(), item.costoUnitario(), TipoIngresoStock.INGRESO_COMPRA,
                            numero, MOTIVO_COMPRA))
                        .collect().last()
                        .replaceWithVoid());
            });
    }

    /**
     * Comprobante anulado. Si era una factura, vuelve lo vendido que todavía no se había devuelto; si había ingresado
     * mercadería (nota de crédito o liquidación), esa mercadería vuelve a salir.
     */
    public Uni<Void> reversar(UUID comprobanteId, String numero) {
        return reservaRepository.findByComprobanteIdAndEstado(comprobanteId, EstadoReserva.CONFIRMADO)
            .chain(vendido -> {
                if (vendido.isEmpty()) {
                    return reversarIngresos(comprobanteId, numero);
                }
                Map<UUID, BigDecimal> todo = vendido.stream().collect(Collectors.toMap(ReservaStock::getItemId,
                    ReservaStock::getCantidad, BigDecimal::add));
                return devolverDeLaFactura(comprobanteId, comprobanteId, vendido, todo, numero, MOTIVO_VENTA_ANULADA);
            });
    }

    private Uni<Void> devolverDeLaFactura(UUID comprobanteId, UUID facturaId, List<ReservaStock> vendido,
            Map<UUID, BigDecimal> pedido, String numero, String motivo) {
        if (vendido.isEmpty()) {
            LogCodificado.warn(LOG, CodigoLog.DEVOLUCION_SIN_SALIDA, "comprobanteId=" + comprobanteId);
            return Uni.createFrom().voidItem();
        }
        return ingresoRepository.findAplicadosByOrigen(facturaId)
            .chain(devuelto -> Multi.createFrom().iterable(RepartoDevolucion.repartir(vendido, devuelto, pedido))
                .onItem().transformToUniAndConcatenate(parte -> kardexService
                    .obtenerCostoDeSalida(parte.itemId(), parte.bodegaId(), ReservaStockService.armarReferencia(facturaId, null))
                    .chain(costo -> ingresar(comprobanteId, facturaId, parte.itemId(), parte.bodegaId(),
                        parte.cantidad(), costo, TipoIngresoStock.DEVOLUCION_VENTA, numero, motivo)))
                .collect().last()
                .replaceWithVoid());
    }

    private Uni<Void> ingresar(UUID comprobanteId, UUID origenId, UUID itemId, UUID bodegaId, BigDecimal cantidad,
            BigDecimal costo, TipoIngresoStock tipo, String numero, String motivo) {
        return kardexService.registrarIngresoDeComprobante(itemId, bodegaId, cantidad, costo, tipo.movimiento(),
                ReservaStockService.armarReferencia(comprobanteId, numero), motivo)
            .chain(movimiento -> ingresoRepository.persist(new IngresoStock(UuidV7.generar(), comprobanteId, origenId,
                itemId, bodegaId, cantidad, movimiento.getCostoUnitario(), tipo, EstadoIngresoStock.APLICADO, Instant.now())))
            .replaceWithVoid();
    }

    /**
     * Saca lo que el comprobante había ingresado. La devolución de una nota de crédito se deja si su factura también se
     * anuló: esa venta ya no existe y la mercadería está en bodega.
     */
    private Uni<Void> reversarIngresos(UUID comprobanteId, String numero) {
        return ingresoRepository.findAplicadosByComprobante(comprobanteId)
            .chain(ingresos -> Multi.createFrom().iterable(ingresos)
                .onItem().transformToUniAndConcatenate(ingreso -> estaAnuladaLaFactura(ingreso.comprobanteOrigenId())
                    .chain(anulada -> anulada ? Uni.createFrom().voidItem() : sacar(ingreso, numero)))
                .collect().last()
                .replaceWithVoid());
    }

    private Uni<Boolean> estaAnuladaLaFactura(UUID facturaId) {
        if (facturaId == null) {
            return Uni.createFrom().item(false);
        }
        return ingresoRepository.findAplicadosByComprobante(facturaId).map(devoluciones -> !devoluciones.isEmpty());
    }

    /** Si la mercadería ya se volvió a vender no hay de dónde sacarla: queda avisado para ajustar a mano. */
    private Uni<Void> sacar(IngresoStock ingreso, String numero) {
        return kardexService.registrarReversoDeIngreso(ingreso.itemId(), ingreso.bodegaId(), ingreso.cantidad(),
                ReservaStockService.armarReferencia(ingreso.comprobanteId(), numero), MOTIVO_INGRESO_ANULADO)
            .chain(sacado -> {
                if (!sacado) {
                    LogCodificado.warn(LOG, CodigoLog.REVERSO_SIN_STOCK, "comprobanteId=" + ingreso.comprobanteId(),
                        ingreso.itemId());
                    return Uni.createFrom().voidItem();
                }
                return ingresoRepository.marcarReversado(ingreso.id()).replaceWithVoid();
            });
    }

    private static boolean esProductoDeLaEmpresa(Item item, String empresaRuc) {
        return item != null && item.esProducto() && item.getRuc().equals(empresaRuc);
    }
}
