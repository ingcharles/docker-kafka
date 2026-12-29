package com.facturacion.inventario.domain.model.enums;

/**
 * Tipo de movimiento del kardex (costeo por promedio ponderado). Una
 * {@link #ENTRADA} recalcula el costo promedio; una {@link #SALIDA} usa el
 * costo promedio vigente sin modificarlo. Los ajustes existen para
 * correcciones manuales (conteo físico, mermas) — un {@link #AJUSTE_POSITIVO}
 * se comporta como una entrada sin costo nuevo (usa el promedio vigente) y
 * un {@link #AJUSTE_NEGATIVO} se comporta como una salida.
 */
public enum TipoMovimientoKardex {
    ENTRADA,
    SALIDA,
    AJUSTE_POSITIVO,
    AJUSTE_NEGATIVO,
    /** Entrada a la bodega de destino de un traspaso: conserva el costo que tenía en la de origen. */
    TRASPASO_ENTRADA,
    /** Salida de la bodega de origen de un traspaso. */
    TRASPASO_SALIDA,
    /** Mercadería que vuelve de una venta (nota de crédito o factura anulada), al costo con que salió. */
    DEVOLUCION_VENTA,
    /** Mercadería comprada con una liquidación de compra. */
    INGRESO_COMPRA,
    /** Sale lo que había ingresado un comprobante que se anuló. */
    ANULACION_ENTRADA
}
