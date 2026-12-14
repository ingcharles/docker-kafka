package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.inventario.application.event.ItemCantidadPayload;
import com.facturacion.inventario.application.service.ReservaStockService.ResultadoReserva;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.entity.ReservaStock;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.domain.repository.ReservaStockRepository;

/** La reserva solo acepta ítems de la empresa del comprobante, tenga o no categoría el ítem. */
class ReservaStockServiceTest {

    private static final String RUC_PROPIO = "1722039953001";
    private static final String RUC_AJENO = "1790011674001";
    private static final BigDecimal UNO = BigDecimal.ONE;

    private final List<UUID> itemsReservados = new ArrayList<>();
    private final List<ReservaStock> reservasGuardadas = new ArrayList<>();

    @Test
    void testDeberiaReservarUnItemDeLaEmpresaSinCategoria() {
        Item item = crearItem(RUC_PROPIO, null);

        ResultadoReserva resultado = reservar(RUC_PROPIO, item).await().indefinitely();

        assertTrue(resultado.exitoso());
        assertEquals(List.of(item.getId()), itemsReservados);
        assertEquals(1, reservasGuardadas.size());
    }

    @Test
    void testDeberiaRechazarUnItemDeOtraEmpresaSinReservarNada() {
        Item propio = crearItem(RUC_PROPIO, null);
        Item ajeno = crearItem(RUC_AJENO, UUID.randomUUID());

        ResultadoReserva resultado = reservar(RUC_PROPIO, propio, ajeno).await().indefinitely();

        assertFalse(resultado.exitoso());
        assertEquals(List.of(ajeno.getId()), resultado.itemsInsuficientes());
        assertTrue(itemsReservados.isEmpty());
        assertTrue(reservasGuardadas.isEmpty());
    }

    @Test
    void testDeberiaRechazarUnItemInexistente() {
        ItemCantidadPayload inexistente = new ItemCantidadPayload(UuidV7.generar(), UNO);

        ResultadoReserva resultado = crearServicio(List.of())
            .reservarTodos(UuidV7.generar(), RUC_PROPIO, List.of(inexistente)).await().indefinitely();

        assertFalse(resultado.exitoso());
        assertEquals(List.of(inexistente.itemId()), resultado.itemsInsuficientes());
    }

    @Test
    void testDeberiaRechazarTodoSiElComandoNoTraeEmpresa() {
        Item item = crearItem(RUC_PROPIO, null);

        ResultadoReserva resultado = reservar(null, item).await().indefinitely();

        assertFalse(resultado.exitoso());
        assertTrue(itemsReservados.isEmpty());
    }

    @Test
    void testDeberiaIgnorarUnServicioDeLaEmpresa() {
        Item servicio = new Item(UuidV7.generar(), RUC_PROPIO, TipoItem.SERVICIO, null, "S-1", null, "Servicio", UNO,
            "UN", BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO, true, "4", null, null, Instant.now(),
            Instant.now());

        ResultadoReserva resultado = reservar(RUC_PROPIO, servicio).await().indefinitely();

        assertTrue(resultado.exitoso());
        assertTrue(itemsReservados.isEmpty());
    }

    private Uni<ResultadoReserva> reservar(String empresaRuc, Item... items) {
        List<ItemCantidadPayload> pedidos = new ArrayList<>();
        for (Item item : items) {
            pedidos.add(new ItemCantidadPayload(item.getId(), UNO));
        }
        return crearServicio(List.of(items)).reservarTodos(UuidV7.generar(), empresaRuc, pedidos);
    }

    private ReservaStockService crearServicio(List<Item> existentes) {
        ItemRepository itemRepository = (ItemRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ItemRepository.class}, (proxy, metodo, argumentos) -> {
                if ("findById".equals(metodo.getName())) {
                    return Uni.createFrom().item(existentes.stream()
                        .filter(item -> item.getId().equals(argumentos[0])).findFirst().orElse(null));
                }
                if ("intentarReservar".equals(metodo.getName())) {
                    itemsReservados.add((UUID) argumentos[0]);
                    return Uni.createFrom().item(1);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        ReservaStockRepository reservaRepository = (ReservaStockRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {ReservaStockRepository.class},
            (proxy, metodo, argumentos) -> {
                if ("persist".equals(metodo.getName())) {
                    reservasGuardadas.add((ReservaStock) argumentos[0]);
                    return Uni.createFrom().item(argumentos[0]);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        return new ReservaStockService(itemRepository, reservaRepository, null);
    }

    private static Item crearItem(String ruc, UUID categoriaId) {
        return new Item(UuidV7.generar(), ruc, TipoItem.PRODUCTO, categoriaId, "P-" + ruc, null, "Producto", UNO, "UN",
            BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.ZERO, true, "4", null, null, Instant.now(), Instant.now());
    }
}
