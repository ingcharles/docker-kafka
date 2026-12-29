package com.facturacion.inventario.domain.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import com.facturacion.inventario.domain.model.entity.IngresoStock;
import com.facturacion.inventario.domain.model.entity.ReservaStock;

/**
 * A qué bodegas vuelve la mercadería de una factura: a las mismas de las que salió y sin pasar de lo vendido en cada una,
 * descontando lo que ya se devolvió antes.
 */
public final class RepartoDevolucion {

    private RepartoDevolucion() {
    }

    /** Lo que vuelve a una bodega. */
    public record Parte(UUID itemId, UUID bodegaId, BigDecimal cantidad) {
    }

    /**
     * @param vendido  reservas confirmadas de la factura
     * @param devuelto devoluciones de la factura que siguen aplicadas
     * @param pedido   cantidad a devolver por ítem
     */
    public static List<Parte> repartir(List<ReservaStock> vendido, List<IngresoStock> devuelto,
            Map<UUID, BigDecimal> pedido) {
        List<Parte> partes = new ArrayList<>();
        List<IngresoStock> porDescontar = new ArrayList<>(devuelto);
        pedido.forEach((itemId, cantidad) -> {
            BigDecimal falta = cantidad;
            for (ReservaStock venta : vendido) {
                if (falta.signum() <= 0 || !itemId.equals(venta.getItemId())) {
                    continue;
                }
                BigDecimal disponible = venta.getCantidad().subtract(descontar(porDescontar, venta));
                BigDecimal parte = falta.min(disponible.max(BigDecimal.ZERO));
                if (parte.signum() > 0) {
                    partes.add(new Parte(itemId, venta.getBodegaId(), parte));
                    falta = falta.subtract(parte);
                }
            }
        });
        return partes;
    }

    /** Lo ya devuelto a la bodega de esa venta; cada devolución se descuenta una sola vez. */
    private static BigDecimal descontar(List<IngresoStock> porDescontar, ReservaStock venta) {
        BigDecimal total = BigDecimal.ZERO;
        for (IngresoStock ingreso : List.copyOf(porDescontar)) {
            if (ingreso.itemId().equals(venta.getItemId()) && ingreso.bodegaId().equals(venta.getBodegaId())) {
                total = total.add(ingreso.cantidad());
                porDescontar.remove(ingreso);
            }
        }
        return total;
    }
}
