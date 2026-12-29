package com.facturacion.inventario.domain.model.enums;

/** Por qué un comprobante ingresó mercadería. */
public enum TipoIngresoStock {
    DEVOLUCION_VENTA(TipoMovimientoKardex.DEVOLUCION_VENTA),
    INGRESO_COMPRA(TipoMovimientoKardex.INGRESO_COMPRA);

    private final TipoMovimientoKardex movimiento;

    TipoIngresoStock(TipoMovimientoKardex movimiento) {
        this.movimiento = movimiento;
    }

    public TipoMovimientoKardex movimiento() {
        return movimiento;
    }
}
