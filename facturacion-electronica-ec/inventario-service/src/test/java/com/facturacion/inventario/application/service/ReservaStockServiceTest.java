package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.id.UuidV7;
import com.facturacion.inventario.application.event.ItemCantidadPayload;
import com.facturacion.inventario.application.service.ReservaStockService.ResultadoReserva;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.entity.ReservaStock;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.repository.BodegaRepository;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.domain.repository.ReservaStockRepository;

/** La reserva solo acepta ítems de la empresa del comprobante, tenga o no categoría el ítem. */
class ReservaStockServiceTest {

    private static final String RUC_PROPIO = "1722039953001";
    private static final String RUC_AJENO = "1790011674001";
    private static final BigDecimal UNO = BigDecimal.ONE;

    private final List<UUID> itemsReservados = new ArrayList<>();
    private final List<ReservaStock> reservasGuardadas = new ArrayList<>();
    private final List<UUID> bodegasReservadas = new ArrayList<>();
    private final List<UUID> bodegasLiberadas = new ArrayList<>();
    private final List<Bodega> bodegas = new ArrayList<>();
    private int filasQueReservaLaBodega = 1;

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
        ItemCantidadPayload inexistente = new ItemCantidadPayload(UuidV7.generar(), UNO, null, null);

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

    @Test
    void testDeberiaReservarEnLaBodegaPrincipalCuandoNoSeIndicaBodega() {
        Item item = crearItem(RUC_PROPIO, null);
        Bodega principal = crearBodega(RUC_PROPIO, true, true);

        ResultadoReserva resultado = reservar(RUC_PROPIO, item).await().indefinitely();

        assertTrue(resultado.exitoso());
        assertEquals(List.of(principal.getId()), bodegasReservadas);
        assertEquals(principal.getId(), reservasGuardadas.get(0).getBodegaId());
    }

    @Test
    void testDeberiaReservarEnLaBodegaIndicada() {
        Item item = crearItem(RUC_PROPIO, null);
        crearBodega(RUC_PROPIO, true, true);
        Bodega secundaria = crearBodega(RUC_PROPIO, false, true);

        ResultadoReserva resultado = crearServicio(List.of(item)).reservarTodos(UuidV7.generar(), RUC_PROPIO,
            List.of(new ItemCantidadPayload(item.getId(), UNO, secundaria.getId(), null))).await().indefinitely();

        assertTrue(resultado.exitoso());
        assertEquals(List.of(secundaria.getId()), bodegasReservadas);
    }

    @Test
    void testDeberiaRechazarUnaBodegaDeOtraEmpresa() {
        Item item = crearItem(RUC_PROPIO, null);
        Bodega ajena = crearBodega(RUC_AJENO, true, true);

        ResultadoReserva resultado = crearServicio(List.of(item)).reservarTodos(UuidV7.generar(), RUC_PROPIO,
            List.of(new ItemCantidadPayload(item.getId(), UNO, ajena.getId(), null))).await().indefinitely();

        assertFalse(resultado.exitoso());
        assertEquals(List.of(item.getId()), resultado.itemsInsuficientes());
        assertTrue(bodegasReservadas.isEmpty());
        assertTrue(reservasGuardadas.isEmpty());
    }

    @Test
    void testDeberiaRechazarUnaBodegaInactiva() {
        Item item = crearItem(RUC_PROPIO, null);
        Bodega inactiva = crearBodega(RUC_PROPIO, false, false);

        ResultadoReserva resultado = crearServicio(List.of(item)).reservarTodos(UuidV7.generar(), RUC_PROPIO,
            List.of(new ItemCantidadPayload(item.getId(), UNO, inactiva.getId(), null))).await().indefinitely();

        assertFalse(resultado.exitoso());
        assertTrue(reservasGuardadas.isEmpty());
    }

    @Test
    void testDeberiaCompensarLasReservasSiUnaBodegaNoTieneExistencia() {
        Item item = crearItem(RUC_PROPIO, null);
        crearBodega(RUC_PROPIO, true, true);
        filasQueReservaLaBodega = 0;

        ResultadoReserva resultado = reservar(RUC_PROPIO, item).await().indefinitely();

        assertFalse(resultado.exitoso());
        assertEquals(List.of(item.getId()), resultado.itemsInsuficientes());
        assertTrue(itemsReservados.isEmpty());
        assertTrue(reservasGuardadas.isEmpty());
    }

    private Bodega crearBodega(String ruc, boolean principal, boolean activa) {
        Bodega bodega = new Bodega(UuidV7.generar(), ruc, "B" + bodegas.size(), "Bodega", null, principal, activa,
            Instant.now(), Instant.now());
        bodegas.add(bodega);
        return bodega;
    }

    private Uni<ResultadoReserva> reservar(String empresaRuc, Item... items) {
        List<ItemCantidadPayload> pedidos = new ArrayList<>();
        for (Item item : items) {
            pedidos.add(new ItemCantidadPayload(item.getId(), UNO, null, null));
        }
        return crearServicio(List.of(items)).reservarTodos(UuidV7.generar(), empresaRuc, pedidos);
    }

    private ReservaStockService crearServicio(List<Item> existentes) {
        ItemRepository itemRepository = (ItemRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ItemRepository.class}, (proxy, metodo, argumentos) -> {
                if ("findAllById".equals(metodo.getName())) {
                    Collection<?> pedidos = (Collection<?>) argumentos[0];
                    return Uni.createFrom().item(existentes.stream().filter(item -> pedidos.contains(item.getId()))
                        .collect(Collectors.toMap(Item::getId, item -> item)));
                }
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
        ExistenciaBodegaRepository existenciaRepository = (ExistenciaBodegaRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {ExistenciaBodegaRepository.class},
            (proxy, metodo, argumentos) -> {
                if ("intentarReservar".equals(metodo.getName())) {
                    if (filasQueReservaLaBodega > 0) {
                        bodegasReservadas.add((UUID) argumentos[1]);
                    }
                    return Uni.createFrom().item(filasQueReservaLaBodega);
                }
                if ("liberarReserva".equals(metodo.getName())) {
                    bodegasLiberadas.add((UUID) argumentos[1]);
                    return Uni.createFrom().item(1);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        BodegaRepository bodegaRepository = (BodegaRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {BodegaRepository.class}, (proxy, metodo, argumentos) -> {
                if ("findById".equals(metodo.getName())) {
                    return Uni.createFrom().item(bodegas.stream()
                        .filter(bodega -> bodega.getId().equals(argumentos[0])).findFirst().orElse(null));
                }
                if ("findPrincipalByRuc".equals(metodo.getName())) {
                    return Uni.createFrom().item(bodegas.stream().filter(bodega -> bodega.isEsPrincipal()
                        && bodega.getRuc().equals(argumentos[0])).findFirst().orElse(null));
                }
                if ("persist".equals(metodo.getName())) {
                    bodegas.add((Bodega) argumentos[0]);
                    return Uni.createFrom().item(argumentos[0]);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        return new ReservaStockService(itemRepository, existenciaRepository, reservaRepository,
            new BodegaService(bodegaRepository, null), null);
    }

    private static Item crearItem(String ruc, UUID categoriaId) {
        return new Item(UuidV7.generar(), ruc, TipoItem.PRODUCTO, categoriaId, "P-" + ruc, null, "Producto", UNO, "UN",
            BigDecimal.TEN, BigDecimal.ZERO, BigDecimal.ZERO, true, "4", null, null, Instant.now(), Instant.now());
    }
}
