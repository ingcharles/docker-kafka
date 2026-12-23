package com.facturacion.inventario.application.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import io.smallrye.mutiny.Uni;

import com.facturacion.commons.exception.ApiException;
import com.facturacion.commons.id.UuidV7;
import com.facturacion.inventario.application.dto.RegistrarTraspasoRequest;
import com.facturacion.inventario.application.dto.TraspasoResponse;
import com.facturacion.inventario.application.mapper.MovimientoKardexResponseMapperImpl;
import com.facturacion.inventario.domain.model.entity.Bodega;
import com.facturacion.inventario.domain.model.entity.Item;
import com.facturacion.inventario.domain.model.entity.MovimientoKardex;
import com.facturacion.inventario.domain.model.enums.TipoItem;
import com.facturacion.inventario.domain.model.enums.TipoMovimientoKardex;
import com.facturacion.inventario.domain.repository.BodegaRepository;
import com.facturacion.inventario.domain.repository.ExistenciaBodegaRepository;
import com.facturacion.inventario.domain.repository.ItemRepository;
import com.facturacion.inventario.domain.repository.MovimientoKardexRepository;

/** El traspaso mueve existencia entre bodegas al costo de la de origen y no cambia el total del ítem. */
class KardexServiceTraspasoTest {

    private static final String RUC = "1722039953001";
    private static final BigDecimal DIEZ = BigDecimal.TEN;
    private static final BigDecimal COSTO = new BigDecimal("2.5000");

    private final Map<String, BigDecimal> disponible = new HashMap<>();
    private final List<MovimientoKardex> movimientos = new ArrayList<>();
    private final Item item = new Item(UuidV7.generar(), RUC, TipoItem.PRODUCTO, null, "P-1", null, "Producto",
        BigDecimal.ONE, "UN", DIEZ, BigDecimal.ZERO, BigDecimal.ZERO, true, "4", null, null, Instant.now(), Instant.now());
    private final Bodega origen = crearBodega(true);
    private final Bodega destino = crearBodega(false);
    private final KardexService servicio = crearServicio();

    @Test
    void testDeberiaMoverLaExistenciaDeUnaBodegaAOtra() {
        sembrarOrigen(DIEZ);

        TraspasoResponse respuesta = servicio.registrarTraspaso(item.getId(), solicitud(origen, destino, "4"))
            .await().indefinitely();

        assertEquals(0, new BigDecimal("6").compareTo(disponible.get(clave(origen))));
        assertEquals(0, new BigDecimal("4").compareTo(disponible.get(clave(destino))));
        assertEquals(TipoMovimientoKardex.TRASPASO_SALIDA.name(), respuesta.getSalida().getTipoMovimiento());
        assertEquals(TipoMovimientoKardex.TRASPASO_ENTRADA.name(), respuesta.getEntrada().getTipoMovimiento());
    }

    @Test
    void testDeberiaTraspasarAlCostoPromedioDeLaBodegaDeOrigen() {
        sembrarOrigen(DIEZ);

        TraspasoResponse respuesta = servicio.registrarTraspaso(item.getId(), solicitud(origen, destino, "4"))
            .await().indefinitely();

        assertEquals(0, COSTO.compareTo(respuesta.getEntrada().getCostoUnitario()));
        assertEquals(0, COSTO.compareTo(respuesta.getEntrada().getCostoPromedioSaldo()));
        assertEquals(0, new BigDecimal("4").compareTo(respuesta.getEntrada().getCantidadSaldo()));
        assertEquals(0, new BigDecimal("6").compareTo(respuesta.getSalida().getCantidadSaldo()));
    }

    @Test
    void testDeberiaRechazarUnTraspasoSiLaBodegaDeOrigenNoTieneSuficiente() {
        sembrarOrigen(new BigDecimal("3"));

        assertThrows(ApiException.class,
            () -> servicio.registrarTraspaso(item.getId(), solicitud(origen, destino, "4")).await().indefinitely());

        assertTrue(movimientos.stream().noneMatch(m -> m.getTipoMovimiento() == TipoMovimientoKardex.TRASPASO_ENTRADA));
    }

    @Test
    void testDeberiaRechazarUnTraspasoAlaMismaBodega() {
        sembrarOrigen(DIEZ);

        assertThrows(ApiException.class,
            () -> servicio.registrarTraspaso(item.getId(), solicitud(origen, origen, "1")).await().indefinitely());
    }

    private void sembrarOrigen(BigDecimal cantidad) {
        disponible.put(clave(origen), cantidad);
        movimientos.add(new MovimientoKardex(UuidV7.generar(), item.getId(), origen.getId(),
            TipoMovimientoKardex.ENTRADA, cantidad, COSTO, cantidad, COSTO, cantidad.multiply(COSTO), null, null,
            Instant.now().minusSeconds(60)));
    }

    private String clave(Bodega bodega) {
        return bodega.getId().toString();
    }

    private Bodega crearBodega(boolean principal) {
        return new Bodega(UuidV7.generar(), RUC, principal ? "001" : "002", "Bodega", null, principal, true,
            Instant.now(), Instant.now());
    }

    private RegistrarTraspasoRequest solicitud(Bodega desde, Bodega hacia, String cantidad) {
        RegistrarTraspasoRequest request = new RegistrarTraspasoRequest();
        request.setBodegaOrigenId(desde.getId());
        request.setBodegaDestinoId(hacia.getId());
        request.setCantidad(new BigDecimal(cantidad));
        return request;
    }

    private KardexService crearServicio() {
        ItemRepository itemRepository = (ItemRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {ItemRepository.class}, (proxy, metodo, argumentos) -> {
                if ("findById".equals(metodo.getName())) {
                    return Uni.createFrom().item(item);
                }
                if ("incrementarDisponible".equals(metodo.getName())) {
                    return Uni.createFrom().item(1);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        ExistenciaBodegaRepository existencias = (ExistenciaBodegaRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {ExistenciaBodegaRepository.class},
            (proxy, metodo, argumentos) -> {
                String bodega = argumentos[1].toString();
                BigDecimal cantidad = (BigDecimal) argumentos[2];
                if ("decrementarDisponible".equals(metodo.getName())) {
                    BigDecimal actual = disponible.getOrDefault(bodega, BigDecimal.ZERO);
                    if (actual.compareTo(cantidad) < 0) {
                        return Uni.createFrom().item(0);
                    }
                    disponible.put(bodega, actual.subtract(cantidad));
                    return Uni.createFrom().item(1);
                }
                if ("incrementarDisponible".equals(metodo.getName())) {
                    disponible.merge(bodega, cantidad, BigDecimal::add);
                    return Uni.createFrom().item(1);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        MovimientoKardexRepository kardex = (MovimientoKardexRepository) Proxy.newProxyInstance(
            getClass().getClassLoader(), new Class<?>[] {MovimientoKardexRepository.class},
            (proxy, metodo, argumentos) -> {
                if ("persist".equals(metodo.getName())) {
                    movimientos.add((MovimientoKardex) argumentos[0]);
                    return Uni.createFrom().item(argumentos[0]);
                }
                if ("findUltimoByItemIdYBodegaId".equals(metodo.getName())) {
                    MovimientoKardex ultimo = null;
                    for (MovimientoKardex movimiento : movimientos) {
                        if (movimiento.getBodegaId().equals(argumentos[1])) {
                            ultimo = movimiento;
                        }
                    }
                    return Uni.createFrom().item(ultimo);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        BodegaRepository bodegas = (BodegaRepository) Proxy.newProxyInstance(getClass().getClassLoader(),
            new Class<?>[] {BodegaRepository.class}, (proxy, metodo, argumentos) -> {
                if ("findById".equals(metodo.getName())) {
                    UUID id = (UUID) argumentos[0];
                    return Uni.createFrom().item(origen.getId().equals(id) ? origen
                        : destino.getId().equals(id) ? destino : null);
                }
                throw new UnsupportedOperationException(metodo.getName());
            });
        return new KardexService(itemRepository, existencias, kardex, new BodegaService(bodegas, null),
            new MovimientoKardexResponseMapperImpl());
    }
}
