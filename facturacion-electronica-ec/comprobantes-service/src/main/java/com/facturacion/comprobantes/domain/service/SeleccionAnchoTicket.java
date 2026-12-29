package com.facturacion.comprobantes.domain.service;

import java.util.List;
import java.util.Optional;

import com.facturacion.comprobantes.domain.model.vo.AnchoTicket;

/** Qué ancho usa un ticket: el pedido; sin pedido, el de la empresa y, si no tiene uno vigente, el habitual. */
public final class SeleccionAnchoTicket {

    private SeleccionAnchoTicket() {
    }

    public static Optional<AnchoTicket> elegir(List<AnchoTicket> disponibles, Integer pedido, String deLaEmpresa) {
        if (pedido != null) {
            return buscar(disponibles, pedido.toString());
        }
        return buscar(disponibles, deLaEmpresa)
            .or(() -> buscar(disponibles, String.valueOf(AnchoTicket.MILIMETROS_POR_DEFECTO)))
            .or(() -> disponibles.stream().findFirst());
    }

    private static Optional<AnchoTicket> buscar(List<AnchoTicket> disponibles, String milimetros) {
        return disponibles.stream().filter(ancho -> String.valueOf(ancho.milimetros()).equals(milimetros)).findFirst();
    }
}
