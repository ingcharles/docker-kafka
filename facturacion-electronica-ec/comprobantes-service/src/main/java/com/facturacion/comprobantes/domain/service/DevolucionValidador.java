package com.facturacion.comprobantes.domain.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.commons.exception.ErrorNegocioException;
import com.facturacion.comprobantes.domain.model.entity.Comprobante;
import com.facturacion.comprobantes.domain.model.entity.DetalleComprobante;
import com.facturacion.comprobantes.shared.error.CodigoError;

/** La mercadería que una nota de crédito devuelve al inventario no puede ser más que la vendida en su factura. */
public final class DevolucionValidador {

    private DevolucionValidador() {
    }

    /**
     * @param original  la factura que se corrige, emitida por este sistema
     * @param lineas    las líneas de la nota
     * @param yaDevuelto cantidad por ítem que ya devolvieron las notas de crédito vigentes de esa factura
     * @param numero    número de la factura (para los mensajes)
     */
    public static void validar(Comprobante original, List<DetalleComprobante> lineas, Map<UUID, BigDecimal> yaDevuelto,
            String numero) {
        Map<UUID, BigDecimal> vendido = sumarPorItem(original.getDetalles().stream()
            .filter(linea -> linea.getItemId() != null).toList());
        sumarPorItem(lineas.stream().filter(DetalleComprobante::isDevuelveInventario).toList()).forEach((itemId, cantidad) -> {
            BigDecimal disponible = vendido.getOrDefault(itemId, BigDecimal.ZERO)
                .subtract(yaDevuelto.getOrDefault(itemId, BigDecimal.ZERO)).max(BigDecimal.ZERO);
            if (cantidad.compareTo(disponible) > 0) {
                throw new ErrorNegocioException(CodigoError.DEVOLUCION_EXCEDE_LO_VENDIDO, obtenerDescripcion(lineas, itemId),
                    cantidad.stripTrailingZeros().toPlainString(), disponible.stripTrailingZeros().toPlainString(), numero);
            }
        });
    }

    private static Map<UUID, BigDecimal> sumarPorItem(List<DetalleComprobante> lineas) {
        return lineas.stream().collect(Collectors.toMap(DetalleComprobante::getItemId, DetalleComprobante::getCantidad,
            BigDecimal::add));
    }

    private static String obtenerDescripcion(List<DetalleComprobante> lineas, UUID itemId) {
        return lineas.stream().filter(linea -> itemId.equals(linea.getItemId())).map(DetalleComprobante::getDescripcion)
            .findFirst().orElse(itemId.toString());
    }
}
